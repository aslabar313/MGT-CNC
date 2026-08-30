
#ifndef COMMAND_ARBITRATOR_H
#define COMMAND_ARBITRATOR_H

#include " ../controller/CNCController.h\
#include <string>
#include <iostream>

enum class CommandPriority {
 EMERGENCY_SAFETY = 1,
 GCODE_JOB = 2,
 NORMAL_MACRO = 3
};

class CommandArbitrator {
private:
 CNCController* controller;

public:
 CommandArbitrator(CNCController* ctrl) : controller(ctrl) {}

 bool executeCommand(const std::string& command, CommandPriority priority, bool isMotionCommand) {
 if (!controller) return false;

 MachineState currentState = controller->getStatus();

 // Safety Command (Pause, Stop, Reset) has HIGHEST priority
 if (priority == CommandPriority::EMERGENCY_SAFETY) {
 std::cout << \[ARBITRATOR] High-Priority Safety Command Approved: \ << command << std::endl;
 return controller->send(command);
 }

 // Rule: When G-Code is RUNNING, motion-producing macro commands MUST BE REJECTED
 if (currentState == MachineState::RUNNING && priority == CommandPriority::NORMAL_MACRO && isMotionCommand) {
 std::cout << \[ARBITRATOR REJECTED] Cannot execute motion macro while G-Code is RUNNING! Command: \ << command << std::endl;
 return false;
 }

 if (currentState == MachineState::DISCONNECTED) {
 std::cout << \[ARBITRATOR REJECTED] Controller is DISCONNECTED. Command: \ << command << std::endl;
 return false;
 }

 std::cout << \[ARBITRATOR APPROVED] Executing Command [Priority \ << (int)priority << \]: \ << command << std::endl;
 return controller->send(command);
 }
};

#endif

