#ifndef TELEMETRY_MANAGER_H
#define TELEMETRY_MANAGER_H

#include "../device/DeviceManager.h"
#include "../controller/CNCState.h"
#include <string>
#include <vector>
#include <iostream>
#include <deque>

struct TelemetryEvent {
    std::string eventType; // "STATE_CHANGE", "ALARM", "JOB_PROGRESS"
    MachineState machineState;
    std::string jobName;
    float progressPercent;
    int alarmCode;
    std::string message;
    int timestamp;
};

class TelemetryManager {
private:
    DeviceManager* deviceManager;
    std::deque<TelemetryEvent> offlineBuffer;
    const size_t MAX_BUFFER_SIZE = 50; // Bounded buffer to prevent memory leaks (FR-10, NFR-04)
    int lastHeartbeatTime;
    int heartbeatCount;
    int syncedEventCount;

public:
    TelemetryManager(DeviceManager* devMgr)
        : deviceManager(devMgr), lastHeartbeatTime(0), heartbeatCount(0), syncedEventCount(0) {}

    // Async heartbeat trigger (FR-04, NFR-01)
    bool sendHeartbeat(int currentUptimeSeconds, int heapFreeBytes = 185000, int rssiDbm = -62) {
        if (!deviceManager->isNetworkAvailable() || deviceManager->getStatus() != CloudConnectionStatus::ONLINE) {
            std::cout << "[IoT TELEMETRY] Heartbeat skipped: Device is OFFLINE." << std::endl;
            return false;
        }

        lastHeartbeatTime = currentUptimeSeconds;
        heartbeatCount++;
        std::cout << "[IoT TELEMETRY] Heartbeat #" << heartbeatCount 
                  << " sent to cloud [Uptime: " << currentUptimeSeconds 
                  << "s, Free Heap: " << heapFreeBytes << "B, RSSI: " << rssiDbm << "dBm]" << std::endl;
        return true;
    }

    // Real-time telemetry dispatch (FR-07, FR-08, FR-09)
    void sendEvent(const std::string& type, MachineState state, const std::string& jobName = "", float progress = 0.0f, int alarmCode = 0, const std::string& msg = "") {
        TelemetryEvent event{type, state, jobName, progress, alarmCode, msg, 1000 + syncedEventCount};

        if (deviceManager->isNetworkAvailable() && deviceManager->getStatus() == CloudConnectionStatus::ONLINE) {
            syncedEventCount++;
            std::cout << "[IoT TELEMETRY PUSH] Direct Event Synced -> Type: " << type 
                      << " | State: " << machineStateToString(state);
            if (!jobName.empty()) std::cout << " | Job: " << jobName << " (" << progress << "%)";
            if (alarmCode > 0) std::cout << " | ALARM CODE: " << alarmCode << " (" << msg << ")";
            std::cout << std::endl;
        } else {
            // Store in bounded offline buffer
            if (offlineBuffer.size() >= MAX_BUFFER_SIZE) {
                offlineBuffer.pop_front(); // Drop oldest event if buffer is full (bounded memory safety)
                std::cout << "[IoT TELEMETRY BUFFER WARNING] Buffer full (" << MAX_BUFFER_SIZE << "). Oldest event dropped." << std::endl;
            }
            offlineBuffer.push_back(event);
            std::cout << "[IoT TELEMETRY BUFFER] Event buffered offline. Total buffered events: " << offlineBuffer.size() << std::endl;
        }
    }

    // Flush buffer on reconnection
    void flushOfflineBuffer() {
        if (offlineBuffer.empty()) return;

        if (deviceManager->isNetworkAvailable() && deviceManager->getStatus() == CloudConnectionStatus::ONLINE) {
            std::cout << "[IoT TELEMETRY FLUSH] Reconnection detected! Flushing " << offlineBuffer.size() << " buffered offline events to cloud..." << std::endl;
            while (!offlineBuffer.empty()) {
                TelemetryEvent event = offlineBuffer.front();
                offlineBuffer.pop_front();
                syncedEventCount++;
                std::cout << "  -> Flushed event: " << event.eventType << " (" << machineStateToString(event.machineState) << ")" << std::endl;
            }
            std::cout << "[IoT TELEMETRY FLUSH] Offline buffer successfully emptied." << std::endl;
        }
    }

    size_t getBufferedEventCount() const {
        return offlineBuffer.size();
    }

    int getSyncedEventCount() const {
        return syncedEventCount;
    }

    int getHeartbeatCount() const {
        return heartbeatCount;
    }
};

#endif
