#ifndef DEVICE_MANAGER_H
#define DEVICE_MANAGER_H

#include "../config/ConfigLoader.h"
#include <string>
#include <iostream>

enum class CloudConnectionStatus {
    DISCONNECTED,
    CONNECTING,
    REGISTERED,
    ONLINE,
    OFFLINE
};

inline const char* cloudStatusToString(CloudConnectionStatus status) {
    switch (status) {
        case CloudConnectionStatus::DISCONNECTED: return "DISCONNECTED";
        case CloudConnectionStatus::CONNECTING: return "CONNECTING";
        case CloudConnectionStatus::REGISTERED: return "REGISTERED";
        case CloudConnectionStatus::ONLINE: return "ONLINE";
        case CloudConnectionStatus::OFFLINE: return "OFFLINE";
        default: return "UNKNOWN";
    }
}

class DeviceManager {
private:
    MachineConfig config;
    CloudConnectionStatus status;
    bool networkAvailable;
    std::string sessionToken;
    int lastSyncTimestamp;

public:
    DeviceManager(const MachineConfig& cfg)
        : config(cfg), status(CloudConnectionStatus::DISCONNECTED), networkAvailable(true), lastSyncTimestamp(0) {}

    void setNetworkAvailable(bool available) {
        networkAvailable = available;
        if (!networkAvailable) {
            status = CloudConnectionStatus::OFFLINE;
            std::cout << "[IoT DEVICE MANAGER] Network connection lost! Cloud status: OFFLINE." << std::endl;
        } else {
            std::cout << "[IoT DEVICE MANAGER] Network interface online." << std::endl;
        }
    }

    bool isNetworkAvailable() const {
        return networkAvailable;
    }

    bool registerAndAuthenticate() {
        std::cout << "[IoT DEVICE MANAGER] Initiating authentication with Cloud Endpoint: " << config.cloudEndpoint << std::endl;
        std::cout << "[IoT DEVICE MANAGER] Device ID: " << config.deviceId << " | Machine ID: " << config.machineId << std::endl;

        if (!networkAvailable) {
            status = CloudConnectionStatus::OFFLINE;
            std::cout << "[IoT DEVICE MANAGER] Authentication failed: No network connection available." << std::endl;
            std::cout << "[IoT DEVICE MANAGER] Non-blocking rule enforced: Controller remains 100% operational locally." << std::endl;
            return false;
        }

        if (config.deviceToken.empty()) {
            status = CloudConnectionStatus::DISCONNECTED;
            std::cout << "[IoT DEVICE MANAGER] Authentication failed: Device token missing in config." << std::endl;
            return false;
        }

        // Simulated TLS HTTPS POST handshake to /api/device/register
        sessionToken = "session-token-tls-" + config.deviceId;
        status = CloudConnectionStatus::ONLINE;
        lastSyncTimestamp = 100;
        std::cout << "[IoT DEVICE MANAGER] Handshake successful! TLS session established." << std::endl;
        std::cout << "[IoT DEVICE MANAGER] Status: ONLINE | Session: " << sessionToken << std::endl;
        return true;
    }

    CloudConnectionStatus getStatus() const {
        return status;
    }

    const MachineConfig& getConfig() const {
        return config;
    }

    std::string getSessionToken() const {
        return sessionToken;
    }
};

#endif
