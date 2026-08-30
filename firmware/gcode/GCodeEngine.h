
#ifndef GCODE_ENGINE_H
#define GCODE_ENGINE_H

#include 'IGCodeReader.h'
#include 'GCodeParser.h'
#include 'GCodeError.h'
#include '../controller/CNCController.h'
#include <functional>
#include <iostream>

using ProgressCallback = std::function<void(int currentLine, int totalLines, float progressPercent)>;
using ErrorCallback = std::function<void(int lineNum, ErrorCode errCode, const std::string& errorMsg)>;

class GCodeEngine {
private:
    CNCController* controller;
    IGCodeReader* reader;
    ProgressCallback onProgress;
    ErrorCallback onError;
    ErrorCode lastErrorCode;

public:
    GCodeEngine(CNCController* ctrl, IGCodeReader* rdr) 
        : controller(ctrl), reader(rdr), onProgress(nullptr), onError(nullptr), lastErrorCode(ErrorCode::NONE) {}

    void setProgressCallback(ProgressCallback cb) { onProgress = cb; }
    void setErrorCallback(ErrorCallback cb) { onError = cb; }

    ErrorCode getLastError() const { return lastErrorCode; }

    bool executeJob(const std::string& filePath) {
        if (!controller || !reader) return false;
        
        if (controller->getStatus() == MachineState::DISCONNECTED) {
            lastErrorCode = ErrorCode::HARDWARE_ERROR;
            std::cout << '[G-CODE ENGINE] ERROR: Controller is DISCONNECTED.' << std::endl;
            if (onError) onError(0, lastErrorCode, 'Controller is DISCONNECTED');
            return false;
        }

        if (!reader->open(filePath)) {
            lastErrorCode = ErrorCode::HARDWARE_ERROR;
            std::cout << '[G-CODE ENGINE] ERROR: Failed to open file.' << std::endl;
            if (onError) onError(0, lastErrorCode, 'Failed to open G-Code file');
            return false;
        }

        std::cout << '[G-CODE ENGINE] Starting G-Code Execution Job...' << std::endl;
        
        std::string rawLine;
        while (reader->readLine(rawLine)) {
            if (controller->getStatus() == MachineState::PAUSED) {
                std::cout << '[G-CODE ENGINE] Job is PAUSED at line ' << reader->getCurrentLineNumber() << std::endl;
                return false;
            }

            if (controller->getStatus() == MachineState::STOPPED || controller->getStatus() == MachineState::ERROR) {
                std::cout << '[G-CODE ENGINE] Job Aborted.' << std::endl;
                return false;
            }

            int lineNum = (int)reader->getCurrentLineNumber();

            ParsedGCodeLine parsed = GCodeParser::parseAndValidate(rawLine);
            if (!parsed.isValid) {
                lastErrorCode = ErrorCode::INVALID_COMMAND;
                std::cout << '[G-CODE ENGINE] VALIDATION ERROR at line ' << lineNum << ': ' << parsed.errorMessage << std::endl;
                if (onError) onError(lineNum, lastErrorCode, parsed.errorMessage);
                controller->stop();
                reader->close();
                return false;
            }

            if (parsed.command.empty()) continue;

            bool success = controller->send(parsed.command);
            if (!success) {
                lastErrorCode = ErrorCode::RESPONSE_TIMEOUT;
                std::cout << '[G-CODE ENGINE] HARDWARE TIMEOUT/SEND ERROR at line ' << lineNum << std::endl;
                if (onError) onError(lineNum, lastErrorCode, 'Command execution timed out or failed');
                controller->stop();
                reader->close();
                return false;
            }

            if (onProgress && reader->getTotalLines() > 0) {
                float percent = (float)lineNum / (float)reader->getTotalLines() * 100.0f;
                onProgress(lineNum, (int)reader->getTotalLines(), percent);
            }
        }

        reader->close();
        lastErrorCode = ErrorCode::NONE;
        std::cout << '[G-CODE ENGINE] Job COMPLETED successfully!' << std::endl;
        return true;
    }
};

#endif

