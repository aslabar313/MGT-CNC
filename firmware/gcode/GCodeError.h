
#ifndef GCODE_ERROR_H
#define GCODE_ERROR_H

enum class ErrorCode {
    NONE,
    INVALID_COMMAND,
    RESPONSE_TIMEOUT,
    HARDWARE_ERROR,
    ABORTED
};

inline const char* errorCodeToString(ErrorCode err) {
    switch (err) {
        case ErrorCode::NONE: return 'NONE';
        case ErrorCode::INVALID_COMMAND: return 'INVALID_COMMAND';
        case ErrorCode::RESPONSE_TIMEOUT: return 'RESPONSE_TIMEOUT';
        case ErrorCode::HARDWARE_ERROR: return 'HARDWARE_ERROR';
        case ErrorCode::ABORTED: return 'ABORTED';
        default: return 'UNKNOWN_ERROR';
    }
}

#endif

