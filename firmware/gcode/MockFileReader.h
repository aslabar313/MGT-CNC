
#ifndef MOCK_FILE_READER_H
#define MOCK_FILE_READER_H

#include " IGCodeReader.h\
#include <vector>
#include <sstream>

class MockFileReader : public IGCodeReader {
private:
 std::vector<std::string> lines;
 size_t currentIndex;

public:
 MockFileReader() : currentIndex(0) {}

 void setMockContent(const std::string& content) {
 lines.clear();
 currentIndex = 0;
 std::stringstream ss(content);
 std::string line;
 while (std::getline(ss, line)) {
 lines.push_back(line);
 }
 }

 bool open(const std::string& path) override {
 currentIndex = 0;
 return true;
 }

 bool readLine(std::string& line) override {
 if (currentIndex < lines.size()) {
 line = lines[currentIndex++];
 return true;
 }
 return false;
 }

 void close() override {
 currentIndex = 0;
 }

 size_t getTotalLines() const override {
 return lines.size();
 }

 size_t getCurrentLineNumber() const override {
 return currentIndex;
 }
};

#endif

