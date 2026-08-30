
#ifndef IGCODE_READER_H
#define IGCODE_READER_H

#include <string>

class IGCodeReader {
public:
    virtual ~IGCodeReader() = default;
    virtual bool open(const std::string& path) = 0;
    virtual bool readLine(std::string& line) = 0;
    virtual void close() = 0;
    virtual size_t getTotalLines() const = 0;
    virtual size_t getCurrentLineNumber() const = 0;
};

#endif

