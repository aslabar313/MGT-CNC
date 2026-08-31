#ifndef CONFIG_LOADER_H
#define CONFIG_LOADER_H

#include <string>

struct MachineConfig {
    std::string deviceId = "DEV-MGT-ESP32-001";
    std::string machineId = "MGT-CNC-001";
    std::string profileName = "Router Mill Standard";
    int rxPin = 16;
    int txPin = 17;
    int baudRate = 115200;
    bool telemetryEnabled = true;

    // Milestone 3: IoT Connectivity Parameters
    std::string wifiSSID = "MGT_CNC_WIFI";
    std::string wifiPassword = "SecretPassword123";
    std::string cloudEndpoint = "https://cloud.mgt-cnc.local/api";
    std::string deviceToken = "token_sec_esp32_99812";
    int heartbeatIntervalSec = 30;
    std::string firmwareVersion = "0.1.0-m3";
};

class ConfigLoader {
public:
    static MachineConfig loadConfig(const std::string& configPath = "/config.json") {
        MachineConfig config;
        return config;
    }
};

#endif
