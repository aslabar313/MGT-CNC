import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const {
            deviceId = 'MGT-CNC-ESP32-001',
            machineName = 'Mill-Master Pro 3040',
            machineProfile = '3-Axis CNC Router',
            category = 'Woodworking',
            controllerType = 'GRBL',
            baudRate = 115200,
            stepX = 400.0,
            stepY = 400.0,
            stepZ = 800.0,
            wifiSsid = 'YOUR_WIFI_SSID',
            wifiPassword = 'YOUR_WIFI_PASSWORD',
            apiEndpoint = 'https://mgt-cnc.saas.internal/api'
        } = body;

        const generatedToken = `MGT_SEC_${Buffer.from(`${deviceId}-${Date.now()}`).toString('hex').slice(0, 24).toUpperCase()}`;

        const arduinoCode = `/*
 * MGT-CNC Smart Machine Modular Firmware v2.0.0 (Production Dual-Core Architecture)
 * ----------------------------------------------------------------------------------
 * Target Hardware : ESP32-S3 Board (FreeRTOS Dual-Core Enabled)
 * Target Device ID: ${deviceId}
 * Machine Name    : ${machineName}
 * Profile         : ${machineProfile} (${category})
 * Controller      : ${controllerType} @ ${baudRate} baud
 * Generated At    : ${new Date().toISOString()}
 * ----------------------------------------------------------------------------------
 * ARDUINO IDE COMPILATION GUIDE:
 * 1. Install ESP32 Board Package (v2.0.14+).
 * 2. Board: "ESP32S3 Dev Module". Flash: 16MB (QIO), PSRAM: Enabled.
 * 3. Select COM Port -> Click Upload.
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <HardwareSerial.h>
#include <ArduinoJson.h>

// --- DEVICE IDENTIFICATION & UNIQUE SECURITY TOKEN ---
const char* DEVICE_ID       = "${deviceId}";
const char* MACHINE_NAME    = "${machineName}";
const char* MACHINE_PROFILE = "${machineProfile}";
const char* DEVICE_TOKEN    = "${generatedToken}";
const char* API_BASE_URL    = "${apiEndpoint}";

// --- NETWORK CONFIGURATION ---
const char* WIFI_SSID     = "${wifiSsid}";
const char* WIFI_PASSWORD = "${wifiPassword}";

// --- MOTION CONTROLLER HARDWARE PINOUT (ESP32-S3 SAFE UART1) ---
#define GRBL_UART_NUM     1
#define GRBL_TX_PIN       43  // Safe GPIO for ESP32-S3 UART1 TX
#define GRBL_RX_PIN       44  // Safe GPIO for ESP32-S3 UART1 RX
#define GRBL_BAUD_RATE    ${baudRate}
#define HARDWARE_ESTOP_PIN 4   // Active LOW E-STOP Interrupt Pin
#define STATUS_LED_PIN    2

// --- MACHINE STEPPER RESOLUTION ---
const float STEPS_PER_MM_X = ${stepX}.0;
const float STEPS_PER_MM_Y = ${stepY}.0;
const float STEPS_PER_MM_Z = ${stepZ}.0;

// System State Machine
enum class MachineState { IDLE, RUNNING, PAUSED, ALARM, E_STOP_ACTIVE };
volatile MachineState g_currentMachineState = MachineState::IDLE;

// Hardware Serial Instance
HardwareSerial SerialGrbl(GRBL_UART_NUM);

// ISR Hardware Emergency Stop Handler
void IRAM_ATTR handleHardwareESTOP_ISR() {
    g_currentMachineState = MachineState::E_STOP_ACTIVE;
    SerialGrbl.write('!'); // Send Real-time FeedHold
    SerialGrbl.write(0x18); // Send Soft Reset (Ctrl+X)
}

// -----------------------------------------------------------------------------
// CORE 1 TASK: High-Priority CNC Motion Control & Safety (Non-Blocking)
// -----------------------------------------------------------------------------
void TaskCNCControl(void *pvParameters) {
    SerialGrbl.begin(GRBL_BAUD_RATE, SERIAL_8N1, GRBL_RX_PIN, GRBL_TX_PIN);
    pinMode(HARDWARE_ESTOP_PIN, INPUT_PULLUP);
    attachInterrupt(digitalPinToInterrupt(HARDWARE_ESTOP_PIN), handleHardwareESTOP_ISR, FALLING);

    char rxBuffer[256];
    size_t rxIndex = 0;

    for (;;) {
        // E-STOP Active Safety Lock
        if (g_currentMachineState == MachineState::E_STOP_ACTIVE) {
            digitalWrite(STATUS_LED_PIN, (millis() % 200 < 100) ? HIGH : LOW);
            vTaskDelay(pdMS_TO_TICKS(50));
            continue;
        }

        // Non-blocking Serial Parser for GRBL Realtime Responses (<Idle|MPos:...>)
        while (SerialGrbl.available() > 0) {
            char c = SerialGrbl.read();
            if (c == '\\n' || c == '\\r') {
                if (rxIndex > 0) {
                    rxBuffer[rxIndex] = '\\0';
                    if (rxBuffer[0] == '<') {
                        if (strstr(rxBuffer, "Idle")) g_currentMachineState = MachineState::IDLE;
                        else if (strstr(rxBuffer, "Run")) g_currentMachineState = MachineState::RUNNING;
                        else if (strstr(rxBuffer, "Hold")) g_currentMachineState = MachineState::PAUSED;
                        else if (strstr(rxBuffer, "Alarm")) g_currentMachineState = MachineState::ALARM;
                    }
                    rxIndex = 0;
                }
            } else if (rxIndex < sizeof(rxBuffer) - 1) {
                rxBuffer[rxIndex++] = c;
            }
        }

        // Serial Pass-Through Terminal
        while (Serial.available() > 0) {
            SerialGrbl.write(Serial.read());
        }

        vTaskDelay(pdMS_TO_TICKS(5)); // 200Hz Polling Rate
    }
}

// -----------------------------------------------------------------------------
// CORE 0 TASK: Low-Priority Network WiFi & Telemetry Manager
// -----------------------------------------------------------------------------
void TaskNetworkTelemetry(void *pvParameters) {
    unsigned long lastHeartbeat = 0;

    for (;;) {
        if (WiFi.status() != WL_CONNECTED) {
            WiFi.mode(WIFI_STA);
            WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
            vTaskDelay(pdMS_TO_TICKS(5000));
        } else {
            if (millis() - lastHeartbeat > 10000) {
                lastHeartbeat = millis();
                
                HTTPClient http;
                http.begin(String(API_BASE_URL) + "/device/heartbeat");
                http.addHeader("Content-Type", "application/json");

                StaticJsonDocument<256> doc;
                doc["deviceId"] = DEVICE_ID;
                doc["uptimeSeconds"] = millis() / 1000;
                doc["heapFreeBytes"] = ESP.getFreeHeap();
                doc["rssiDbm"] = WiFi.RSSI();

                String jsonBody;
                serializeJson(doc, jsonBody);
                http.POST(jsonBody);
                http.end();
            }
        }

        vTaskDelay(pdMS_TO_TICKS(1000)); // 1Hz Loop Rate
    }
}

void setup() {
    Serial.begin(115200);
    pinMode(STATUS_LED_PIN, OUTPUT);
    digitalWrite(STATUS_LED_PIN, HIGH);

    // Create FreeRTOS Tasks on Core 1 and Core 0
    xTaskCreatePinnedToCore(TaskCNCControl, "TaskCNC", 8192, NULL, 5, NULL, 1);
    xTaskCreatePinnedToCore(TaskNetworkTelemetry, "TaskNet", 8192, NULL, 1, NULL, 0);
}

void loop() {
    vTaskDelete(NULL);
}
`;

        return NextResponse.json({
            success: true,
            deviceId,
            machineName,
            deviceToken: generatedToken,
            code: arduinoCode,
            filename: `mgt_cnc_${deviceId.toLowerCase().replace(/[^a-z0-9]/g, '_')}.ino`
        });
    } catch (error: any) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
