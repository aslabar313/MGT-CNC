
#ifndef GCODE_ENGINE_H
#define GCODE_ENGINE_H

#include " GCodeReader.h\
#include \GCodeParser.h\
#include \../controller/CNCController.h\
#include <functional>
#include <iostream>

using ProgressCallback = std::function<void(int currentLine, int totalLines, float progressPercent)>;
using ErrorCallback = std::function<void(int lineNum, const std::string& errorMsg)>;

class GCodeEngine {
private:
 CNCController* controller;
 GCodeReader reader;
 ProgressCallback onProgress;
 ErrorCallback onError;

public:
 GCodeEngine(CNCController* ctrl) : controller(ctrl), onProgress(nullptr), onError(nullptr) {}

 void setProgressCallback(ProgressCallback cb) { onProgress = cb; }
 void setErrorCallback(ErrorCallback cb) { onError = cb; }

 void loadFile(const std::string& mockContent) {
 reader.loadMockContent(mockContent);
 }

 bool executeJob() {
 if (!controller) return false;
 
 if (controller->getStatus() == MachineState::DISCONNECTED) {
 std::cout << \[G-CODE ENGINE] ERROR: Controller is DISCONNECTED.\ << std::endl;
 if (onError) onError(0, \Controller is DISCONNECTED\);
 return false;
 }

 std::cout << \[G-CODE ENGINE] Starting G-Code Execution Job...\ << std::endl;
 
 // Execute line by line (Flow Control: READ -> PARSE -> VALIDATE -> QUEUE -> SEND -> WAIT -> NEXT)
 while (reader.hasNextLine()) {
 if (controller->getStatus() == MachineState::PAUSED) {
 std::cout << \[G-CODE ENGINE] Job is PAUSED at line \ << reader.getCurrentLineNumber() << std::endl;
 return false;
 }

 if (controller->getStatus() == MachineState::STOPPED || controller->getStatus() == MachineState::ERROR) {
 std::cout << \[G-CODE ENGINE] Job Aborted.\ << std::endl;
 return false;
 }

 int lineNum = (int)reader.getCurrentLineNumber() + 1;
 std::string rawLine = reader.readNextLine();

 ParsedGCodeLine parsed = GCodeParser::parseAndValidate(rawLine);
 if (!parsed.isValid) {
 std::cout << \[G-CODE ENGINE] VALIDATION ERROR at line \ << lineNum << \: \ << parsed.errorMessage << std::endl;
 if (onError) onError(lineNum, parsed.errorMessage);
 controller->stop();
 return false;
 }

 if (parsed.command.empty()) continue; // Skip blank/comments

 bool success = controller->send(parsed.command);
 if (!success) {
 std::cout << \[G-CODE ENGINE] SEND ERROR at line \ << lineNum << std::endl;
 if (onError) onError(lineNum, \Command execution failed at controller\);
 controller->stop();
 return false;
 }

 float percent = (float)lineNum / (float)reader.getTotalLines() * 100.0f;
 if (onProgress) onProgress(lineNum, (int)reader.getTotalLines(), percent);
 }

 std::cout << \[G-CODE ENGINE] Job COMPLETED successfully!\ << std::endl;
 return true;
 }
};

#endif

