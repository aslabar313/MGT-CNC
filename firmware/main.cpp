
#include <iostream>
#include 'controller/MockController.h'
#include 'macro/CommandArbitrator.h'
#include 'macro/MacroSandbox.h'

int main() {
    std::cout << '=== MGT-CNC Part 3 Sandboxed Macro Engine & Security Audit ===' << std::endl;

    MockController mockCtrl;
    mockCtrl.connect();

    CommandArbitrator arbitrator(&mockCtrl);
    MacroSandbox sandbox(&arbitrator);

    std::cout << '\n--- SECURITY TEST 1: Attempting require ---' << std::endl;
    bool sec1 = sandbox.executeMacro('const fs = require(" fs\);');
 std::cout << 'Result: ' << (sec1 ? 'ALLOWED' : 'REJECTED (PASSED)') << std::endl;

 std::cout << '\n--- SECURITY TEST 2: Attempting eval ---' << std::endl;
 bool sec2 = sandbox.executeMacro('eval(\cnc.send\);');
 std::cout << 'Result: ' << (sec2 ? 'ALLOWED' : 'REJECTED (PASSED)') << std::endl;

 std::cout << '\n--- SECURITY TEST 3: Attempting fetch ---' << std::endl;
 bool sec3 = sandbox.executeMacro('fetch(\http://malicious.com\);');
 std::cout << 'Result: ' << (sec3 ? 'ALLOWED' : 'REJECTED (PASSED)') << std::endl;

 std::cout << '\n--- ARBITRATION TEST 4: Motion Macro Execution ---' << std::endl;
 bool motionResult = arbitrator.executeCommand('G0 X10', CommandPriority::NORMAL_MACRO, true);

 std::cout << '\n--- ARBITRATION TEST 5: Emergency Pause Command ---' << std::endl;
 bool emergencyResult = arbitrator.executeCommand('~', CommandPriority::EMERGENCY_SAFETY, false);

 std::cout << '\n=== MGT-CNC Part 3 Verification Completed ===' << std::endl;
 return 0;
}

