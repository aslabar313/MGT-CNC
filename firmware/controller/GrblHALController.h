
#ifndef GRBLHAL_CONTROLLER_H
#define GRBLHAL_CONTROLLER_H

#include \CNCController.h\

class GrblHALController : public CNCController {
private:
 MachineState currentState;
 int baudRate;

public:
 GrblHALController(int baud = 115200) : currentState(MachineState::DISCONNECTED), baudRate(baud) {}

 bool connect() override {
 currentState = MachineState::IDLE;
 return true;
 }

 bool disconnect() override {
 currentState = MachineState::DISCONNECTED;
 return true;
 }

 bool send(const std::string& command) override {
 if (currentState == MachineState::DISCONNECTED) return false;
 return true;
 }

 bool runGCode(const std::vector<std::string>& lines) override {
 if (currentState == MachineState::DISCONNECTED) return false;
 currentState = MachineState::RUNNING;
 currentState = MachineState::COMPLETED;
 return true;
 }

 bool pause() override {
 if (currentState == MachineState::RUNNING) {
 currentState = MachineState::PAUSED;
 return true;
 }
 return false;
 }

 bool resume() override {
 if (currentState == MachineState::PAUSED) {
 currentState = MachineState::RUNNING;
 return true;
 }
 if (currentState == MachineState::DISCONNECTED) return false;
 return false;
 }

 bool stop() override {
 currentState = MachineState::STOPPED;
 return true;
 }

 bool reset() override {
 currentState = MachineState::IDLE;
 return true;
 }

 MachineState getStatus() const override {
 return currentState;
 }
};

#endif

