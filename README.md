# Smart Safety Helmet — 3D Realistic Working Prototype

An interactive, offline-ready **3D WebGL Smart Safety Helmet prototype** faithfully recreating every exterior detail, internal electronics module, and live smart safety feature from the design concept.

## How to Run
Open `index.html` directly in **Google Chrome** or **Microsoft Edge** (no Node.js, npm, or internet connection required!).

## Included 3D Elements
- **Exterior Full-Face Helmet**: Matte-black sculpted aerodynamic shell, clear curved polycarbonate visor (hinged open/close!), red anodized pivot accent tabs, air intake vents, chin strap & quick-release buckle, side glowing LED indicator strips, front vertical LED strip, rear 7-diode LED brake/alert bar, and clickable red left-jaw **SOS button**.
- **All 8 Internal Electronics Modules** (visible in **X-Ray**, **Interior Cavity**, and **Exploded** views):
  1. **ESP32 Microcontroller** (RF shield, gold pins, silkscreen, micro-USB, status LED)
  2. **GPS Module (NEO-6M)** (ceramic patch antenna, gold center pin, blinking fix LED)
  3. **GSM Module (SIM800L)** (blue PCB, SIMCom RF shield badge, status LED)
  4. **MPU6050 Sensor (GY-521)** (6-axis IMU chip, X/Y markings, status LED)
  5. **MQ-3 Alcohol Sensor** (orange collar, woven steel mesh dome, dynamic heater glow)
  6. **Ultrasonic Sensor (HC-SR04)** (dual metallic transducers + 3D pulsing sonar waves)
  7. **Battery (Rechargeable)** (3.7V 2500mAh blue heat-shrink Li-Ion pack)
  8. **Buzzer (Piezo Alarm)** (acoustic port + pulsing wave ring)
- **Color-Coded 3D Wiring Harness** with animated signal pulses.
- **Interactive Projected Callout Labels** matching the reference diagram.

## Working Smart Features
- **In-Built GPS Tracking**: Live offline vector map, simulated riding route, heading cone, breadcrumb trail, optional **Use My GPS** real browser geolocation, Copy Coordinates & Open Google Maps link.
- **SOS Emergency Alert System**: Trigger from top bar, SOS tab, or directly clicking the **3D helmet's red jaw button**. Runs simulated SIM800L GSM AT-commands (`AT`, `AT+CMGF=1`, `AT+CMGS`, `ATD`), updates OLED display to `"SOS Sent!"`, generates SMS payload with live Google Maps link, shows a live simulated phone call overlay with Web Audio ringtone, and logs events.
- **Emergency Contacts Manager**: Add, remove, set primary, toggle SMS & Auto-Call per contact (saved in `localStorage`), plus real `tel:` and `sms:` mobile launch links.
- **Accident Detection (MPU6050)**: Live X/Y/Z G-force oscilloscope graph + one-click **Simulate Crash Impact (8.9G)** with 3D helmet impact tilt, floor shockwave, red LED strobe, Web Audio buzzer alarm, and cancellable 10-second SOS countdown.
- **Alcohol Detection (MQ-3)**: Adjustable BAC/PPM slider, vapor particle cloud inside the 3D sensor, ignition interlock status, and warning LED + buzzer alert.
- **Obstacle Detection (HC-SR04)**: Distance slider, Auto Sweep mode, 3D sonar rings + approaching obstacle proxy, and distance-scaled piezo proximity beeps.
- **Smart Indicators**: Riding (Blue), Safe Mode (Green), Turn Left/Right (Amber), Brake Light, Alcohol Flash, Accident Alert (LED + Buzzer).

## Hardware Firmware
See `firmware/smart_helmet.ino` for a real ESP32 Arduino sketch matching the exact pinout shown inside the app's **Pinout** modal.
