
#ifndef CNC_CONTROLLER_H
#define CNC_CONTROLLER_H

#include <string>
#include <vector>
#include \CNCState.h\

class CNCController {
public:
 virtual ~CNCController() {}

 virtual bool connect() = 0;
 virtual bool disconnect() = 0;
 virtual bool send(const std::string& command) = 0;
 virtual bool runGCode(const std::vector<std::string>& lines) = 0;
 virtual bool pause() = 0;
 virtual bool resume() = 0;
 virtual bool stop() = 0;
 virtual bool reset() = 0;
 virtual MachineState getStatus() const = 0;
};

#endif

