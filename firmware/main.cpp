
#include <iostream>
#include " controller/MockController.h\
#include \gcode/GCodeEngine.h\

int main() {
 std::cout << \=== MGT-CNC Part 2 G-Code Engine Verification ===\ << std::endl;

 MockController mockCtrl;
 mockCtrl.connect();

 GCodeEngine engine(&mockCtrl);

 engine.setProgressCallback([](int currentLine, int totalLines, float percent) {
 std::cout << \[UI CALLBACK] Line \ << currentLine << \/\ << totalLines << std::endl;
 });

 engine.setErrorCallback([](int lineNum, const std::string& errorMsg) {
 std::cout << \[UI ERROR CALLBACK] Line \ << lineNum << \: \ << errorMsg << std::endl;
 });

 std::cout << \\n--- TEST SCENARIO 1: Valid G-Code Stream Execution ---\ << std::endl;
 std::string validGCode = \G0 X0 Y0 Z5\nG21\nG1 Z-2 F200\nG1 X50 Y0 F500\nG0 Z5\;
 engine.loadFile(validGCode);
 engine.executeJob();

 std::cout << \\n--- TEST SCENARIO 2: Invalid G-Code Syntax Error ---\ << std::endl;
 std::string invalidGCode = \G0 X0 Y0\nINVALID_COMMAND_XYZ\nG0 Z5\;
 engine.loadFile(invalidGCode);
 engine.executeJob();

 std::cout << \\n=== MGT-CNC Part 2 Verification Completed ===\ << std::endl;
 return 0;
}

