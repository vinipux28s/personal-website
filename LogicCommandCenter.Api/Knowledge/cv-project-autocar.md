# AUTOCAR #009 and the autonomous driving simulator

Oleksandr designed a four-wheel robot for the IROC driving course. He used Python, OpenCV, a bird’s-eye perspective transform for lane fitting, OpenSCAD for the chassis design and a Raspberry Pi 5 controller. A second-lap regression test checks how the robot handles a gap in the lane markings.

The recorded 160-second simulator run covered 25.597 m with four lane reacquisitions and a maximum center offset of 7.55 mm. A shorter 33.817-second showcase simulation recorded 7.47 mm. All 31 software tests and seven acceptance checks passed. The simulator benchmark measured 260.1 FPS mean capacity and 4.297 ms p95 frame time on an x86-64 development machine. It includes simulation and rendering. Physical performance and Raspberry Pi throughput remain unverified. The gallery distinguishes the simulator recording from the AI-generated visual demonstration.

The case study is at https://autonomous-car.oleksandr-vinichenko.com/ and the recorded results are at https://gitlab.com/vinipux28/autonomous-car/-/blob/main/reports/pi5-verification.json.
