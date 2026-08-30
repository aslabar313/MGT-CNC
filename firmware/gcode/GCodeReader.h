
#ifndef GCODE_READER_H
#define GCODE_READER_H

#include <string>
#include <vector>
#include <sstream>
#include <iostream>

class GCodeReader {
private:
    std::vector<std::string> lines;
    size_t currentIndex;

public:
    GCodeReader() : currentIndex(0) {}

    void loadMockContent(const std::string& content) {
        lines.clear();
        currentIndex = 0;
        std::stringstream ss(content);
        std::string line;
        while (std::getline(ss, line)) {
            lines.push_back(line);
        }
    }

    bool hasNextLine() const {
        return currentIndex < lines.size();
    }

    std::string readNextLine() {
        if (!hasNextLine()) return \\;
        return lines[currentIndex++];
    }

    size_t getTotalLines() const {
        return lines.size();
    }

    size_t getCurrentLineNumber() const {
        return currentIndex;
    }

    void resetStream() {
        currentIndex = 0;
    }
};

#endif

