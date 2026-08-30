
#ifndef GCODE_PARSER_H
#define GCODE_PARSER_H

#include <string>
#include <algorithm>
#include <cctype>

struct ParsedGCodeLine {
    std::string rawLine;
    std::string command;
    bool isValid;
    std::string errorMessage;
};

class GCodeParser {
public:
    static ParsedGCodeLine parseAndValidate(const std::string& raw) {
        ParsedGCodeLine result;
        result.rawLine = raw;
        
        // Trim whitespace & strip comments (anything after ; or inside parenthesis)
        std::string cleaned = raw;
        size_t commentIdx = cleaned.find(';');
        if (commentIdx != std::string::npos) {
            cleaned = cleaned.substr(0, commentIdx);
        }
        
        // Trim leading & trailing spaces
        cleaned.erase(0, cleaned.find_first_not_of(" \\t\\r\\n\));
 cleaned.erase(cleaned.find_last_not_of(" \\t\\r\\n\) + 1);

        if (cleaned.empty()) {
            result.command = \\;
            result.isValid = true; // Empty / comment lines are valid skips
            return result;
        }

        result.command = cleaned;
        
        // Basic Validation Rule: Check if line starts with valid G-Code letter (G, M, T, F, S, $, etc.)
        char firstChar = std::toupper(cleaned[0]);
        if (firstChar == 'G' || firstChar == 'M' || firstChar == 'T' || firstChar == 'F' || firstChar == 'S' || firstChar == '$') {
            result.isValid = true;
            result.errorMessage = \\;
        } else {
            result.isValid = false;
            result.errorMessage = \Invalid Command Syntax: Must start with G M T F S or $\;
        }

        return result;
    }
};

#endif

