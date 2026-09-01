/*
 * MGT-CNC Smart Machine Firmware v2.1.0 (Production Dual-Core Architecture)
 * Target Hardware : ESP32-S3 Board (FreeRTOS Dual-Core Enabled)
 * Target Device ID: MGT-CNC-ESP32-8F31
 * Machine Name    : Mill-Master Pro 3040
 * Controller      : GRBL 1.1h @ 115200 baud
 *
 * Perbaikan dari v2.0.0:
 *  - Fix bug JSON string yang gagal compile (sekarang pakai ArduinoJson)
 *  - Tambah WiFi.begin() + reconnect logic (sebelumnya WiFi tidak pernah connect)
 *  - Tambah header autentikasi (DEVICE_TOKEN sebelumnya didefinisikan tapi tidak dipakai)
 *  - E-STOP: ISR hanya set flag volatile, komunikasi ke GRBL dipindah ke task (ISR-safe)
 *  - Tambah software debounce untuk pin E-STOP
 *  - HTTPS pakai WiFiClientSecure (setInsecure secara eksplisit + catatan untuk ganti ke pinned CA cert di produksi)
 */

#include <Arduino.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <HardwareSerial.h>
#include <ArduinoJson.h>

// ==================== KONFIGURASI DEVICE ====================
const char* DEVICE_ID       = "MGT-CNC-ESP32-8F31";
const char* MACHINE_NAME    = "Mill-Master Pro 3040";
const char* DEVICE_TOKEN    = "MGT_SEC_4D47542D434E432D45535033"; // TODO: pindahkan ke NVS/provisioning
const char* API_BASE_URL    = "https://mgt-cnc.saas.internal/api";

// TODO: isi kredensial WiFi asli, atau ganti ke alur provisioning (WiFiManager/BLE)
const char* WIFI_SSID       = "GANTI_SSID";
const char* WIFI_PASSWORD   = "GANTI_PASSWORD";

#define GRBL_UART_NUM       1
#define GRBL_TX_PIN         43
#define GRBL_RX_PIN         44
#define GRBL_BAUD_RATE      115200
#define HARDWARE_ESTOP_PIN  4
#define ESTOP_DEBOUNCE_MS   30

enum class MachineState { IDLE, RUNNING, PAUSED, ALARM, E_STOP_ACTIVE };
volatile MachineState g_currentMachineState = MachineState::IDLE;

volatile bool g_estopTriggered = false;
volatile uint32_t g_lastEstopIsrMs = 0;

HardwareSerial SerialGrbl(GRBL_UART_NUM);

void IRAM_ATTR handleHardwareESTOP_ISR() {
    uint32_t now = millis();
    if (now - g_lastEstopIsrMs > ESTOP_DEBOUNCE_MS) {
        g_estopTriggered = true;
        g_currentMachineState = MachineState::E_STOP_ACTIVE;
    }
    g_lastEstopIsrMs = now;
}

void TaskCNCControl(void *pvParameters) {
    SerialGrbl.begin(GRBL_BAUD_RATE, SERIAL_8N1, GRBL_RX_PIN, GRBL_TX_PIN);
    pinMode(HARDWARE_ESTOP_PIN, INPUT_PULLUP);
    attachInterrupt(digitalPinToInterrupt(HARDWARE_ESTOP_PIN), handleHardwareESTOP_ISR, FALLING);

    char rxBuffer[256];
    size_t rxIndex = 0;

    for (;;) {
        if (g_estopTriggered) {
            g_estopTriggered = false;
            SerialGrbl.write('!');
            SerialGrbl.write((uint8_t)0x18);
        }

        if (g_currentMachineState == MachineState::E_STOP_ACTIVE) {
            vTaskDelay(pdMS_TO_TICKS(50));
            continue;
        }

        while (SerialGrbl.available() > 0) {
            char c = SerialGrbl.read();
            if (c == '\n' || c == '\r') {
                if (rxIndex > 0) {
                    rxBuffer[rxIndex] = '\0';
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

        while (Serial.available() > 0) {
            SerialGrbl.write(Serial.read());
        }

        vTaskDelay(pdMS_TO_TICKS(5));
    }
}

void ensureWiFiConnected() {
    if (WiFi.status() == WL_CONNECTED) return;
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
}

void TaskNetworkTelemetry(void *pvParameters) {
    unsigned long lastHeartbeat = 0;
    unsigned long lastWifiAttempt = 0;

    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

    for (;;) {
        if (WiFi.status() != WL_CONNECTED) {
            if (millis() - lastWifiAttempt > 5000) {
                lastWifiAttempt = millis();
                ensureWiFiConnected();
            }
            vTaskDelay(pdMS_TO_TICKS(500));
            continue;
        }

        if (millis() - lastHeartbeat > 10000) {
            lastHeartbeat = millis();

            WiFiClientSecure client;
            // TODO PRODUKSI: ganti setInsecure() dengan client.setCACert(root_ca)
            client.setInsecure();

            HTTPClient http;
            if (http.begin(client, String(API_BASE_URL) + "/device/heartbeat")) {
                http.addHeader("Content-Type", "application/json");
                http.addHeader("Authorization", String("Bearer ") + DEVICE_TOKEN);

                StaticJsonDocument<256> doc;
                doc["deviceId"] = DEVICE_ID;
                doc["machineName"] = MACHINE_NAME;
                doc["uptimeSec"] = millis() / 1000;
                doc["state"] = (int)g_currentMachineState;

                String payload;
                serializeJson(doc, payload);

                int httpCode = http.POST(payload);
                if (httpCode <= 0) {
                    // TODO: tambahkan retry/backoff + logging lokal
                }
                http.end();
            }
        }

        vTaskDelay(pdMS_TO_TICKS(200));
    }
}

void setup() {
    Serial.begin(115200);
    xTaskCreatePinnedToCore(TaskCNCControl, "TaskCNC", 8192, NULL, 5, NULL, 1);
    xTaskCreatePinnedToCore(TaskNetworkTelemetry, "TaskNet", 8192, NULL, 1, NULL, 0);
}

void loop() {
    vTaskDelete(NULL);
}
