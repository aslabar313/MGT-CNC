
#ifndef MACRO_SANDBOX_H
#define MACRO_SANDBOX_H

#include 'CommandArbitrator.h'
#include <string>
#include <iostream>

class MacroSandbox {
private:
    CommandArbitrator* arbitrator;

public:
    MacroSandbox(CommandArbitrator* arb) : arbitrator(arb) {}

    bool executeMacro(const std::string& jsCode) {
        std::cout << '[SANDBOX ENGINE] Evaluating Macro Script...' << std::endl;

        if (jsCode.find('require') != std::string::npos) {
            std::cout << '[SANDBOX SECURITY VIOLATION] Access to require is FORBIDDEN!' << std::endl;
            return false;
        }
        if (jsCode.find('eval') != std::string::npos) {
            std::cout << '[SANDBOX SECURITY VIOLATION] Dynamic eval is FORBIDDEN!' << std::endl;
            return false;
        }
        if (jsCode.find('fetch') != std::string::npos || jsCode.find('http') != std::string::npos) {
            std::cout << '[SANDBOX SECURITY VIOLATION] Network access (fetch) is FORBIDDEN!' << std::endl;
            return false;
        }
        if (jsCode.find('fs') != std::string::npos || jsCode.find('file') != std::string::npos) {
            std::cout << '[SANDBOX SECURITY VIOLATION] Direct filesystem access (fs) is FORBIDDEN!' << std::endl;
            return false;
        }

        if (jsCode.find('cnc.home()') != std::string::npos) {
            return arbitrator->executeCommand('', CommandPriority::NORMAL_MACRO, true);
        }
        if (jsCode.find('cnc.pause()') != std::string::npos) {
            return arbitrator->executeCommand('~', CommandPriority::EMERGENCY_SAFETY, false);
        }
        if (jsCode.find('cnc.stop()') != std::string::npos) {
            return arbitrator->executeCommand('\x18', CommandPriority::EMERGENCY_SAFETY, false);
        }
        if (jsCode.find('cnc.reset()') != std::string::npos) {
            return arbitrator->executeCommand('\x18', CommandPriority::EMERGENCY_SAFETY, false);
        }
        if (jsCode.find('cnc.send') != std::string::npos) {
            return arbitrator->executeCommand('G0 X10', CommandPriority::NORMAL_MACRO, true);
        }

        std::cout << '[SANDBOX ERROR] No valid allowlisted CNC API call recognized in script.' << std::endl;
        return false;
    }
};

#endif

