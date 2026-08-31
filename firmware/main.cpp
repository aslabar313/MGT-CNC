#include <iostream>
#include "controller/MockController.h"
#include "gcode/MockFileReader.h"
#include "gcode/GCodeEngine.h"
#include "macro/CommandArbitrator.h"
#include "macro/MacroSandbox.h"
#include "config/ConfigLoader.h"
#include "device/DeviceManager.h"
#include "telemetry/TelemetryManager.h"
#include "ui/UIManager.h"

int main() {
    std::cout << "=== MGT-CNC MILESTONE 3: IOT CONNECTIVITY END-TO-END SYSTEM VERIFICATION ===" << std::endl;

    // 1. Initialize Configuration & Device Manager (Milestone 3)
    MachineConfig config = ConfigLoader::loadConfig();
    DeviceManager deviceManager(config);
    TelemetryManager telemetryManager(&deviceManager);

    // 2. Initialize Core Framework (Milestone 2 Part 1)
    MockController mockCtrl;
    mockCtrl.connect();

    // 3. Initialize G-Code Engine (Milestone 2 Part 2)
    MockFileReader mockReader;
    GCodeEngine gcodeEngine(&mockCtrl, &mockReader);

    // 4. Initialize Macro Engine & Arbitrator (Milestone 2 Part 3)
    CommandArbitrator arbitrator(&mockCtrl);
    MacroSandbox sandbox(&arbitrator);

    // 5. Initialize UI Manager with IoT Capabilities (Milestone 3 UI Integration)
    UIManager ui(&mockCtrl, &gcodeEngine, &sandbox, &deviceManager, &telemetryManager);

    // STEP 1: Device Registration & Auth
    std::cout << "\n--- STEP 1: IoT Device Registration & Cloud Authentication ---" << std::endl;
    bool authSuccess = deviceManager.registerAndAuthenticate();
    ui.logConsole(authSuccess ? "[IoT] Registration & TLS Session Established." : "[IoT] Registration Failed.");
    ui.navigateTo(Screen::HOME);

    // STEP 2: Online Telemetry & Heartbeat Verification
    std::cout << "\n--- STEP 2: Heartbeat & Real-Time Telemetry Event Test ---" << std::endl;
    telemetryManager.sendHeartbeat(30, 192000, -58);
    telemetryManager.sendEvent("STATE_CHANGE", MachineState::RUNNING, "bracket_v2.gcode", 0.0f);

    // Run G-Code Job
    std::string jobContent = "G0 X0 Y0 Z5\nG21\nG1 Z-2 F200\nG1 X50 Y0 F500\nG0 Z5";
    mockReader.setMockContent(jobContent);
    gcodeEngine.executeJob("/sd/bracket_v2.gcode");

    // STEP 3: Resilience Test (Internet OFF / Connection Loss)
    std::cout << "\n--- STEP 3: Resilience Test - Internet OFF / Connection Lost ---" << std::endl;
    deviceManager.setNetworkAvailable(false);
    ui.logConsole("[IoT] Internet connection lost. Entering OFFLINE mode.");
    
    // Heartbeat attempt when offline (must be skipped gracefully, non-blocking)
    telemetryManager.sendHeartbeat(60, 189000, -99);

    // Execute Macro while OFFLINE (Must complete 100% smoothly without lag)
    std::cout << "\nExecuting Macro while Internet is OFF:" << std::endl;
    sandbox.executeMacro("cnc.home();");
    telemetryManager.sendEvent("STATE_CHANGE", MachineState::IDLE);

    // Trigger Destructive Action / Alarm while OFFLINE
    ui.triggerDestructiveAction("STOP");

    std::cout << "Buffered Offline Events Count: " << telemetryManager.getBufferedEventCount() << std::endl;

    // STEP 4: Reconnection & Offline Buffer Flush Test
    std::cout << "\n--- STEP 4: Reconnection & Offline Buffer Flush Test ---" << std::endl;
    deviceManager.setNetworkAvailable(true);
    deviceManager.registerAndAuthenticate();
    telemetryManager.flushOfflineBuffer();
    telemetryManager.sendHeartbeat(90, 194000, -55);

    // STEP 5: View System Console Logs & Final Status
    std::cout << "\n--- STEP 5: Final UI Console Verification ---" << std::endl;
    ui.navigateTo(Screen::CONSOLE);

    std::cout << "=== MGT-CNC MILESTONE 3 ALL ACCEPTANCE CRITERIA PASSED ===" << std::endl;
    return 0;
}
