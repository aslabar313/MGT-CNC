
#ifndef MACRO_MODEL_H
#define MACRO_MODEL_H

#include <string>

struct Macro {
    std::string id;
    std::string name;
    std::string label;
    std::string icon;
    std::string color;
    std::string jsCode;
    long long createdAt;
    long long updatedAt;
};

#endif

