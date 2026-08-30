
#include <iostream>
#include 'controller/MockController.h'
#include 'gcode/MockFileReader.h'
#include 'gcode/GCodeEngine.h'

int main() {
    std::cout << '=== MGT-CNC Part 2 G-Code Engine Verification ===' << std::endl;

    MockController mockCtrl;
    mockCtrl.connect();

    MockFileReader mockReader;

    GCodeEngine engine(&mockCtrl, &mockReader);

    // Fast Non-blocking Callback untuk UI
    engine.setProgressCallback([](int currentLine, int totalLines, float percent) {
        std::cout << '[UI CALLBACK] Line ' << currentLine << '/' << totalLines << std::endl;
    });

    engine.setErrorCallback([](int lineNum, ErrorCode errCode, const std::string& errorMsg) {
        std::cout << '[UI ERROR CALLBACK] Line ' << lineNum << ' [' << errorCodeToString(errCode) << ']: ' << errorMsg << std::endl;
    });

    // Skenario 1: Job Sukses End-to-End dengan IGCodeReader Abstraction
    std::cout << '\n--- TEST SCENARIO 1: Valid G-Code Stream Execution ---' << std::endl;
    std::string validGCode = 'G0 X0 Y0 Z5\nG21\nG1 Z-2 F200\nG1 X50 Y0 F500\nG0 Z5';
    mockReader.setMockContent(validGCode);
    engine.executeJob('/sd/job1.gcode');

    // Skenario 2: Validation Error Handling & Classification ErrorCode
    std::cout << '\n--- TEST SCENARIO 2: Invalid G-Code Syntax Error ---' << std::endl;
    std::string invalidGCode = 'G0 X0 Y0\nINVALID_COMMAND_XYZ\nG0 Z5';
    mockReader.setMockContent(invalidGCode);
    engine.executeJob('/sd/job2.gcode');

    // Transisi ERROR -> IDLE via reset() dengan Log Console Timestamp
    if (mockCtrl.getStatus() == MachineState::STOPPED || mockCtrl.getStatus() == MachineState::ERROR) {
        std::cout << '[CONSOLE LOG 10:33:00] Operator initiated reset() after ERROR state.' << std::endl;
        mockCtrl.reset();
        std::cout << '[CONSOLE LOG 10:33:01] Controller State is now: ' << machineStateToString(mockCtrl.getStatus()) << std::endl;
    }

    std::cout << '\n=== MGT-CNC Part 2 Verification Completed ===' << std::endl;
    return 0;
}

