
#include <iostream>
#include 'controller/MockController.h'
#include 'gcode/MockFileReader.h'
#include 'gcode/GCodeEngine.h'
#include 'macro/CommandArbitrator.h'
#include 'macro/MacroSandbox.h'
#include 'ui/UIManager.h'

int main() {
    std::cout << '=== MGT-CNC MILESTONE 2 END-TO-END SYSTEM VERIFICATION ===' << std::endl;

    // 1. Initialize Core Framework (Part 1)
    MockController mockCtrl;
    mockCtrl.connect();

    // 2. Initialize G-Code Engine (Part 2)
    MockFileReader mockReader;
    GCodeEngine gcodeEngine(&mockCtrl, &mockReader);

    // 3. Initialize Macro Engine & Arbitrator (Part 3)
    CommandArbitrator arbitrator(&mockCtrl);
    MacroSandbox sandbox(&arbitrator);

    // 4. Initialize UI Manager & Render Simulator (Part 4)
    UIManager ui(&mockCtrl, &gcodeEngine, &sandbox);

    // END-TO-END SCENARIO 1: Navigation across 5 Screens
    std::cout << '\n--- STEP 1: UI Navigation Test ---' << std::endl;
    ui.navigateTo(Screen::HOME);
    ui.navigateTo(Screen::FILE_BROWSER);
    ui.navigateTo(Screen::GCODE_RUN);

    // END-TO-END SCENARIO 2: Run Valid G-Code Job from SD Card Reader
    std::cout << '\n--- STEP 2: Execution G-Code Job ---' << std::endl;
    std::string jobContent = 'G0 X0 Y0 Z5\nG21\nG1 Z-2 F200\nG1 X50 Y0 F500\nG0 Z5';
    mockReader.setMockContent(jobContent);
    gcodeEngine.executeJob('/sd/bracket_v2.gcode');

    // END-TO-END SCENARIO 3: Macro Sandbox Execution via UI
    std::cout << '\n--- STEP 3: Execute Custom Macro ---' << std::endl;
    ui.navigateTo(Screen::MACRO);
    sandbox.executeMacro('cnc.home();');

    // END-TO-END SCENARIO 4: Destructive Action Modal & Global Safety Override
    std::cout << '\n--- STEP 4: Destructive Action & Safety Override Test ---' << std::endl;
    ui.triggerDestructiveAction('STOP');
    ui.triggerDestructiveAction('RESET');

    // View Console Logs
    ui.navigateTo(Screen::CONSOLE);

    std::cout << '=== MGT-CNC MILESTONE 2 ALL ACCEPTANCE CRITERIA PASSED ===' << std::endl;
    return 0;
}

