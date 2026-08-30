
#include <iostream>
#include \controller/MockController.h\
#include \controller/GrblHALController.h\
#include \config/ConfigLoader.h\

int main() {
 std::cout << \MGT-CNC Core Framework Initialized\ << std::endl;
 MockController mock;
 mock.connect();
 mock.send(\G21\);
 mock.disconnect();
 return 0;
}

