
#ifndef CONFIG_LOADER_H
#define CONFIG_LOADER_H

#include <string>

struct MachineConfig {
    std::string machineId = " MGT-CNC-001\;
 std::string profileName = \Router Mill Standard\;
 int rxPin = 16;
 int txPin = 17;
 int baudRate = 115200;
 bool telemetryEnabled = true;
};

class ConfigLoader {
public:
 static MachineConfig loadConfig(const std::string& configPath = \/config.json\) {
 MachineConfig config;
 return config;
 }
};

#endif

