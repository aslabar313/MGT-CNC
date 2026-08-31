#ifndef UI_MANAGER_H
#define UI_MANAGER_H

#include "../controller/CNCController.h"
#include "../gcode/GCodeEngine.h"
#include "../macro/MacroSandbox.h"
#include "../device/DeviceManager.h"
#include "../telemetry/TelemetryManager.h"
#include <iostream>
#include <string>
#include <vector>

enum class Screen {
    HOME,
    FILE_BROWSER,
    GCODE_RUN,
    MACRO,
    CONSOLE
};

inline const char* screenToString(Screen s) {
    switch (s) {
        case Screen::HOME: return "HOME_SCREEN";
        case Screen::FILE_BROWSER: return "FILE_BROWSER_SCREEN";
        case Screen::GCODE_RUN: return "GCODE_RUN_SCREEN";
        case Screen::MACRO: return "MACRO_SCREEN";
        case Screen::CONSOLE: return "CONSOLE_SCREEN";
        default: return "UNKNOWN";
    }
}

class UIManager {
private:
    CNCController* controller;
    GCodeEngine* gcodeEngine;
    MacroSandbox* sandbox;
    DeviceManager* deviceManager;
    TelemetryManager* telemetryManager;
    Screen currentScreen;
    std::vector<std::string> consoleLogs;

public:
    UIManager(CNCController* ctrl, GCodeEngine* eng, MacroSandbox* sb, DeviceManager* devMgr = nullptr, TelemetryManager* telemMgr = nullptr)
        : controller(ctrl), gcodeEngine(eng), sandbox(sb), deviceManager(devMgr), telemetryManager(telemMgr), currentScreen(Screen::HOME) {
        
        if (gcodeEngine) {
            gcodeEngine->setProgressCallback([this](int line, int total, float percent) {
                this->onProgressUpdate(line, total, percent);
            });
            gcodeEngine->setErrorCallback([this](int line, ErrorCode code, const std::string& msg) {
                this->onErrorOccurred(line, code, msg);
            });
        }
    }

    void navigateTo(Screen screen) {
        currentScreen = screen;
        render();
    }

    void logConsole(const std::string& msg) {
        consoleLogs.push_back(msg);
    }

    bool triggerDestructiveAction(const std::string& actionName) {
        std::cout << "[UI MODAL CONFIRMATION] Action: " << actionName << " requested. Confirmed (YES)." << std::endl;
        if (actionName == "STOP") {
            controller->stop();
            logConsole("[UI] Operator confirmed STOP action.");
            if (telemetryManager) telemetryManager->sendEvent("STATE_CHANGE", MachineState::STOPPED);
            render();
            return true;
        }
        if (actionName == "RESET") {
            controller->reset();
            logConsole("[UI] Operator confirmed RESET action.");
            if (telemetryManager) telemetryManager->sendEvent("STATE_CHANGE", MachineState::IDLE);
            render();
            return true;
        }
        return false;
    }

    void onProgressUpdate(int line, int total, float percent) {
        std::cout << "[UI DISPLAY RENDER] Progress Line " << line << "/" << total << " (" << percent << "%)" << std::endl;
        if (telemetryManager) {
            telemetryManager->sendEvent("JOB_PROGRESS", controller->getStatus(), "current_job.gcode", percent);
        }
    }

    void onErrorOccurred(int line, ErrorCode code, const std::string& msg) {
        std::string errStr = "[GLOBAL SAFETY BANNER OVERRIDE - RED ALARM] Line " + std::to_string(line) + ": " + msg;
        logConsole(errStr);
        if (telemetryManager) {
            telemetryManager->sendEvent("ALARM", MachineState::ALARM, "", 0.0f, static_cast<int>(code), msg);
        }
        render();
    }

    void render() {
        std::cout << "==================================================" << std::endl;
        std::cout << "[LVGL TOUCH DISPLAY] Active Screen: " << screenToString(currentScreen);
        
        // Milestone 3 UX Requirement: Status indicator for Cloud Connection on Top Bar
        if (deviceManager) {
            std::cout << " | Cloud: [" << cloudStatusToString(deviceManager->getStatus()) << "]";
        }
        std::cout << std::endl;

        MachineState state = controller->getStatus();

        if (state == MachineState::ALARM || state == MachineState::ERROR) {
            std::cout << "--------------------------------------------------" << std::endl;
            std::cout << "!!! [CRITICAL ALARM / ERROR OVERRIDE] !!!" << std::endl;
            std::cout << "State: " << machineStateToString(state) << " - Immediate Action Required!" << std::endl;
            std::cout << "--------------------------------------------------" << std::endl;
        }

        switch (currentScreen) {
            case Screen::HOME:
                std::cout << "[DISPLAY - HOME] Machine Status: " << machineStateToString(state) << std::endl;
                std::cout << "[DISPLAY - HOME] Quick Macro Access: HOMING | PAUSE | E-STOP" << std::endl;
                break;
            case Screen::FILE_BROWSER:
                std::cout << "[DISPLAY - FILE BROWSER] SD Card Files:" << std::endl;
                std::cout << "  1. /sd/bracket_v2.gcode" << std::endl;
                std::cout << "  2. /sd/plate_mgt.gcode" << std::endl;
                break;
            case Screen::GCODE_RUN:
                std::cout << "[DISPLAY - GCODE RUNNER] Machine State: " << machineStateToString(state) << std::endl;
                std::cout << "[DISPLAY - GCODE RUNNER] START | PAUSE | STOP | RESET" << std::endl;
                break;
            case Screen::MACRO:
                std::cout << "[DISPLAY - MACRO GRID] Custom User Macros:" << std::endl;
                std::cout << "  1. AUTO HOME | 2. TOOL CHANGE | 3. JOG X+" << std::endl;
                break;
            case Screen::CONSOLE:
                std::cout << "[DISPLAY - SYSTEM CONSOLE LOGS]:" << std::endl;
                if (deviceManager) {
                    std::cout << "  [IoT] Cloud Endpoint: " << deviceManager->getConfig().cloudEndpoint << std::endl;
                    std::cout << "  [IoT] Device Status: " << cloudStatusToString(deviceManager->getStatus()) << std::endl;
                }
                if (telemetryManager) {
                    std::cout << "  [IoT] Synced Events: " << telemetryManager->getSyncedEventCount() 
                              << " | Heartbeats: " << telemetryManager->getHeartbeatCount()
                              << " | Buffered: " << telemetryManager->getBufferedEventCount() << std::endl;
                }
                for (const auto& log : consoleLogs) {
                    std::cout << "  " << log << std::endl;
                }
                break;
        }
        std::cout << "==================================================\n" << std::endl;
    }
};

#endif
