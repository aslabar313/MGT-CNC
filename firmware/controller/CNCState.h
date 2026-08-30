
#ifndef CNC_STATE_H
#define CNC_STATE_H

enum class MachineState {
    IDLE,
    READY,
    RUNNING,
    PAUSED,
    COMPLETED,
    STOPPED,
    ERROR,
    DISCONNECTED,
    ALARM
};

inline const char* machineStateToString(MachineState state) {
    switch (state) {
        case MachineState::IDLE: return " IDLE\;
 case MachineState::READY: return \READY\;
 case MachineState::RUNNING: return \RUNNING\;
 case MachineState::PAUSED: return \PAUSED\;
 case MachineState::COMPLETED: return \COMPLETED\;
 case MachineState::STOPPED: return \STOPPED\;
 case MachineState::ERROR: return \ERROR\;
 case MachineState::DISCONNECTED: return \DISCONNECTED\;
 case MachineState::ALARM: return \ALARM\;
 default: return \UNKNOWN\;
 }
}

#endif

