# 🚁 Spark 1 — Drone Controller App

> A full-featured Android application for real-time drone flight control over WiFi, built from scratch with custom ESP32 firmware integration.

[![Platform](https://img.shields.io/badge/Platform-Android-3ddc84?logo=android&logoColor=white)](https://developer.android.com)
[![Built With](https://img.shields.io/badge/Built_With-Capacitor_6-119eff?logo=capacitor&logoColor=white)](https://capacitorjs.com)
[![Protocol](https://img.shields.io/badge/Protocol-WebSocket-010101?logo=websocket&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 📥 Download

**[⬇️ Download Latest APK](release/Spark1-Controller.apk)** — Install directly on any Android 5.1+ device.

---

## 🎯 Overview

**Spark 1 Controller** is a mobile ground-control app that connects to a custom-built drone via WiFi (ESP32 Access Point). It sends real-time SBUS-compatible flight commands over WebSocket and receives telemetry data (battery voltage, signal strength) from the flight controller via MSP protocol.

This project is part of a larger drone development effort that includes:
- **Custom ESP32 firmware** — WiFi AP + WebSocket server + SBUS signal generation + MSP telemetry
- **Flight controller integration** — Betaflight-based FC with MSP telemetry over UART
- **8 unique transmitter interfaces** — From beginner-friendly buttons to advanced joystick + gyroscope control

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| **8 Transmitter Modes** | Joystick, Button, Gyroscope (KINETIC LINK), Elite, and 4 additional specialized interfaces |
| **Real-Time Control** | Sub-50ms latency WebSocket communication for responsive flight |
| **Live Telemetry** | Battery voltage, cell count, and signal strength from FC via MSP protocol |
| **Failsafe System** | Automatic throttle cut and emergency land on connection loss |
| **Auto-Landscape** | Transmitters auto-rotate to landscape even if device rotation is locked |
| **Haptic Feedback** | Configurable vibration for button presses and arm/disarm events |
| **Flight Logging** | Automatic flight time recording with total statistics |
| **Customizable Settings** | Drone IP, default controller, screen wake lock, vibration toggles |

---

## 🏗️ System Architecture

```
┌─────────────────────┐     WiFi (AP Mode)     ┌──────────────┐     SBUS     ┌─────────────────┐
│   Spark 1 App       │◄──────────────────────►│   ESP32      │────────────►│ Flight Controller │
│   (Android)         │     WebSocket           │   Firmware   │             │ (Betaflight)      │
│                     │     ws://192.168.4.1/ws │              │◄────────────│                   │
│  • 8 Transmitters   │                         │  • WiFi AP   │    MSP      │  • PID Control    │
│  • Settings Panel   │                         │  • SBUS Gen  │  Telemetry  │  • Motor Mixing   │
│  • Telemetry Display│                         │  • MSP Parse │             │  • Sensor Fusion  │
│  • Flight Logger    │                         │  • Failsafe  │             │  • Battery ADC    │
└─────────────────────┘                         └──────────────┘             └─────────────────┘
```

---

## 🎮 Transmitter Interfaces

| # | Mode | Control Method | Best For |
|---|------|---------------|----------|
| 1 | **Joystick** | Dual virtual joysticks | Experienced pilots |
| 2 | **Button** | Discrete directional buttons | Beginners |
| 3 | **KINETIC LINK** | Sci-fi interface with built-in failsafe | Safety-conscious flying |
| 4 | **Elite** | Premium UI with full telemetry overlay | Visual preference |
| 5 | **Transmitter 5** | Enhanced joystick with trim controls | Precision flying |
| 6 | **Transmitter 6** | Gyroscope-based motion control | Immersive flying |
| 7 | **Transmitter 7** | Advanced mode with AUX channels | Customization |
| 8 | **Transmitter 8** | Full-featured with camera feed | FPV flying |

---

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (no frameworks — fully hand-coded)
- **Mobile Wrapper**: [Capacitor 6](https://capacitorjs.com/) for native Android packaging
- **Communication**: WebSocket protocol for real-time bidirectional data
- **Hardware Protocol**: SBUS (Serial Bus) for flight commands, MSP (MultiWii Serial Protocol) for telemetry
- **Target Platform**: Android 5.1+ (API 22 – API 34)

---

## 📁 Project Structure

```
spark1-app/
├── src/
│   ├── index.html              # Home screen with transmitter selection
│   ├── css/
│   │   └── main.css            # Global design system
│   ├── js/
│   │   └── main.js             # Navigation, settings, app logic
│   ├── images/
│   │   └── spark1-logo.png     # App logo
│   └── transmitters/           # 8 controller interfaces
│       ├── transmitter1.html   # Joystick mode
│       ├── transmitter2.html   # Button mode
│       ├── transmitter3.html   # KINETIC LINK
│       ├── transmitter4.html   # Elite mode
│       ├── transmitter5.html   # Enhanced joystick
│       ├── transmitter6.html   # Gyroscope
│       ├── transmitter7.html   # Advanced + AUX
│       └── transmitter8.html   # Full-featured + camera
├── android/                    # Native Android project (Capacitor)
├── release/
│   └── Spark1-Controller.apk   # ⬇️ Final installable APK
├── capacitor.config.json       # Capacitor configuration
├── package.json                # Dependencies & scripts
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18+
- [Android Studio](https://developer.android.com/studio) (for building APK)

### Run Locally (Browser Preview)
```bash
git clone https://github.com/Rayees1234/Spark-1-Controller.git
cd Spark-1-Controller
npm install
npm start
# Opens at http://localhost:3000
```

### Build APK
```bash
npx cap sync android
npx cap open android
# Build → Build APK in Android Studio
```

---

## ⚙️ Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| Drone IP | `192.168.4.1` | ESP32 Access Point IP |
| WebSocket Port | `80` | Default HTTP port |
| WebSocket Path | `/ws` | Endpoint for flight commands |
| Default Controller | None | Auto-launch preferred transmitter |
| Screen Wake Lock | On | Prevent screen timeout during flight |
| Haptic Feedback | On | Vibration on button interactions |

---

## 📜 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

**Rayees** — Designed, developed, and tested as a complete end-to-end drone control system.

---

<p align="center">Built with ❤️ for the Spark 1 Drone Project</p>
