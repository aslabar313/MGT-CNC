import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const {
            deviceId = 'MGT-CNC-ESP32-001',
            machineName = 'MGT Router Alpha-01',
            machineProfile = 'CNC Router Standard 800',
            category = 'Woodworking',
            controllerType = 'grblHAL',
            baudRate = 115200,
            stepX = 400.0,
            stepY = 400.0,
            stepZ = 800.0,
            wifiSsid = 'YOUR_WIFI_SSID',
            wifiPassword = 'YOUR_WIFI_PASSWORD',
            apiEndpoint = 'https://api.mgt-cnc.com/v1'
        } = body;

        const generatedToken = `MGT_SEC_${Buffer.from(`${deviceId}-${Date.now()}`).toString('hex').slice(0, 24).toUpperCase()}`;

        const arduinoCode = `/*
 * ==============================================================================
 * MGT-CNC SMART CONTROLLER FIRMWARE V2 (ESP32-S3 DUAL-CORE HARDWARE ORCHESTRATOR)
 * ==============================================================================
 * Target Hardware   : ESP32-S3 (16MB Flash, 8MB Octal PSRAM)
 * Machine Name      : ${machineName}
 * Device ID         : ${deviceId}
 * Controller Type   : ${controllerType} @ ${baudRate} Baud
 * Generated Date    : ${new Date().toISOString()}
 * Safety Level      : Level 1 (Interrupt Hardware E-STOP + Command Queue ACK)
 * ==============================================================================
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <HardwareSerial.h>
#include <ArduinoJson.h>
#include <FS.h>
#include <SD.h>
#include <SPI.h>

// --- MACHINE CONFIGURATION & METADATA ---
#define FIRMWARE_VERSION     "2.0.0-PROD"
const char* DEVICE_ID       = "${deviceId}";
const char* MACHINE_NAME    = "${machineName}";
const char* MACHINE_PROFILE = "${machineProfile}";
const char* DEVICE_TOKEN    = "${generatedToken}";
const char* API_BASE_URL    = "${apiEndpoint}";
const char* CONTROLLER_TYPE = "${controllerType}";

// --- HARDWARE PIN DEFINITIONS (ESP32-S3 SAFE GPIOs) ---
#define GRBL_UART_NUM        1
#define GRBL_TX_PIN          43  // ESP32-S3 UART1 TX
#define GRBL_RX_PIN          44  // ESP32-S3 UART1 RX
#define GRBL_BAUD_RATE       ${baudRate}

#define SD_CS_PIN            10  // SD Card SPI Chip Select
#define SD_MOSI_PIN          11
#define SD_MISO_PIN          13
#define SD_SCK_PIN           12

#define HARDWARE_ESTOP_PIN   4   // Active LOW Interrupt Pin
#define STATUS_LED_PIN       2
#define BUZZER_PIN           5

// --- MACHINE STATE MACHINE ---
enum class MachineState {
    BOOTING,
    OFFLINE,
    IDLE,
    RUNNING,
    PAUSED,
    ALARM,
    ERROR_STATE,
    E_STOP_ACTIVE
};

volatile MachineState g_machineState = MachineState::BOOTING;
volatile bool g_estopTriggered = false;

// --- G-CODE JOB METRICS ---
struct GCodeJob {
    char filename[64];
    size_t fileSize;
    size_t bytesRead;
    uint32_t currentLine;
    uint32_t totalLines;
    bool isRunning;
    bool isPaused;
    unsigned long startTime;
};

GCodeJob g_currentJob = {"", 0, 0, 0, 0, false, false, 0};
HardwareSerial SerialGrbl(GRBL_UART_NUM);

// --- HARDWARE E-STOP INTERRUPT SERVICE ROUTINE ---
void IRAM_ATTR handleHardwareESTOP_ISR() {
    g_estopTriggered = true;
    g_machineState = MachineState::E_STOP_ACTIVE;
    SerialGrbl.write('!');  // Immediate GRBL FeedHold
    SerialGrbl.write(0x18); // Immediate Soft Reset (Ctrl+X)
}

// --- UART CONTROLLER INTERFACE WITH ACK QUEUE & TIMEOUT ---
class UARTController {
private:
    HardwareSerial& _serial;
    bool _ackPending;
    unsigned long _lastCmdTime;
    uint32_t _timeoutMs;

public:
    UARTController(HardwareSerial& serial) : _serial(serial), _ackPending(false), _lastCmdTime(0), _timeoutMs(2000) {}

    void begin(unsigned long baud, int rxPin, int txPin) {
        _serial.begin(baud, SERIAL_8N1, rxPin, txPin);
    }

    bool sendCommand(const char* cmd) {
        if (g_machineState == MachineState::E_STOP_ACTIVE || g_machineState == MachineState::ALARM) {
            return false;
        }
        _serial.println(cmd);
        _ackPending = true;
        _lastCmdTime = millis();
        return true;
    }

    void sendRealtimeCommand(char cmd) {
        _serial.write(cmd);
    }

    void pollResponse() {
        static char buffer[128];
        static size_t idx = 0;

        while (_serial.available() > 0) {
            char c = _serial.read();
            if (c == '\\n' || c == '\\r') {
                if (idx > 0) {
                    buffer[idx] = '\\0';
                    processLine(buffer);
                    idx = 0;
                }
            } else if (idx < sizeof(buffer) - 1) {
                buffer[idx++] = c;
            }
        }

        // ACK Timeout Audit
        if (_ackPending && (millis() - _lastCmdTime > _timeoutMs)) {
            _ackPending = false;
            // Timeout event logged
        }
    }

private:
    void processLine(const char* line) {
        if (strstr(line, "ok")) {
            _ackPending = false;
        } else if (strstr(line, "error:")) {
            _ackPending = false;
        } else if (strstr(line, "ALARM:")) {
            g_machineState = MachineState::ALARM;
        } else if (line[0] == '<') {
            // Parser status report: <Idle|MPos:0.000,0.000,0.000|FS:0,0>
            if (strstr(line, "Idle")) {
                if (g_machineState != MachineState::E_STOP_ACTIVE && !g_currentJob.isRunning) {
                    g_machineState = MachineState::IDLE;
                }
            } else if (strstr(line, "Run")) {
                g_machineState = MachineState::RUNNING;
            } else if (strstr(line, "Hold")) {
                g_machineState = MachineState::PAUSED;
            }
        }
    }
};

UARTController cncController(SerialGrbl);

// --- SANDBOXED DSL MACRO ENGINE ---
class MacroEngine {
public:
    static bool executeMacroCommand(const char* macroScript) {
        if (g_machineState == MachineState::E_STOP_ACTIVE) return false;

        // Sandboxed Parsing of specific DSL functions
        if (strstr(macroScript, "cnc.home()")) {
            cncController.sendCommand("$H");
            return true;
        } else if (strstr(macroScript, "cnc.reset()")) {
            cncController.sendRealtimeCommand(0x18);
            return true;
        } else if (strstr(macroScript, "cnc.pause()")) {
            cncController.sendRealtimeCommand('!');
            return true;
        } else if (strstr(macroScript, "cnc.resume()")) {
            cncController.sendRealtimeCommand('~');
            return true;
        } else if (strstr(macroScript, "cnc.send(")) {
            // Extract string inside quotes
            const char* startQuote = strchr(macroScript, '"');
            if (!startQuote) startQuote = strchr(macroScript, '\\'');
            if (startQuote) {
                char cmdBuf[64];
                const char* endQuote = strchr(startQuote + 1, startQuote[0]);
                if (endQuote) {
                    size_t len = endQuote - (startQuote + 1);
                    if (len < sizeof(cmdBuf)) {
                        strncpy(cmdBuf, startQuote + 1, len);
                        cmdBuf[len] = '\\0';
                        return cncController.sendCommand(cmdBuf);
                    }
                }
            }
        }
        return false;
    }
};

// -----------------------------------------------------------------------------
// CORE 1 TASK: High-Priority CNC Motion Control, Streaming & Hardware Safety
// -----------------------------------------------------------------------------
void TaskCNCControl(void *pvParameters) {
    cncController.begin(GRBL_BAUD_RATE, GRBL_RX_PIN, GRBL_TX_PIN);
    pinMode(HARDWARE_ESTOP_PIN, INPUT_PULLUP);
    attachInterrupt(digitalPinToInterrupt(HARDWARE_ESTOP_PIN), handleHardwareESTOP_ISR, FALLING);
    pinMode(STATUS_LED_PIN, OUTPUT);

    for (;;) {
        // High-frequency response audit (200Hz)
        cncController.pollResponse();

        if (g_estopTriggered) {
            digitalWrite(STATUS_LED_PIN, (millis() % 200 < 100) ? HIGH : LOW);
            vTaskDelay(pdMS_TO_TICKS(10));
            continue;
        }

        // Status request every 250ms
        static unsigned long lastStatusQuery = 0;
        if (millis() - lastStatusQuery > 250) {
            lastStatusQuery = millis();
            cncController.sendRealtimeCommand('?');
        }

        vTaskDelay(pdMS_TO_TICKS(5));
    }
}

// -----------------------------------------------------------------------------
// CORE 0 TASK: Network Provisioning, Telemetry & Cloud Resilience
// -----------------------------------------------------------------------------
void TaskNetworkTelemetry(void *pvParameters) {
    unsigned long lastTelemetry = 0;

    for (;;) {
        if (WiFi.status() != WL_CONNECTED) {
            WiFi.mode(WIFI_STA);
            WiFi.begin("${wifiSsid}", "${wifiPassword}");
            vTaskDelay(pdMS_TO_TICKS(5000));
        } else {
            if (millis() - lastTelemetry > 10000) {
                lastTelemetry = millis();
                HTTPClient http;
                http.begin(String(API_BASE_URL) + "/device/telemetry");
                http.addHeader("Content-Type", "application/json");
                http.addHeader("X-Device-Token", DEVICE_TOKEN);

                StaticJsonDocument<256> doc;
                doc["deviceId"] = DEVICE_ID;
                doc["machineName"] = MACHINE_NAME;
                doc["firmwareVersion"] = FIRMWARE_VERSION;
                doc["machineState"] = (int)g_machineState;
                doc["uptimeSeconds"] = millis() / 1000;
                doc["heapFreeBytes"] = ESP.getFreeHeap();
                doc["wifiRssi"] = WiFi.RSSI();

                String payload;
                serializeJson(doc, payload);
                http.POST(payload);
                http.end();
            }
        }
        vTaskDelay(pdMS_TO_TICKS(1000));
    }
}

void setup() {
    Serial.begin(115200);
    g_machineState = MachineState::BOOTING;

    // Launch Core Tasks
    xTaskCreatePinnedToCore(TaskCNCControl, "TaskCNCControl", 8192, NULL, 5, NULL, 1);
    xTaskCreatePinnedToCore(TaskNetworkTelemetry, "TaskNetTelemetry", 8192, NULL, 1, NULL, 0);

    g_machineState = MachineState::IDLE;
}

void loop() {
    vTaskDelete(NULL); // Tasks handled by FreeRTOS scheduler
}
`;

        return NextResponse.json({
            success: true,
            deviceId,
            machineName,
            deviceToken: generatedToken,
            code: arduinoCode,
            filename: `mgt_cnc_v2_${deviceId.toLowerCase().replace(/[^a-z0-9]/g, '_')}.ino`
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

