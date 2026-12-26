<div align="center">

<!-- PROJECT BANNER -->
<img src="Assets/banner.png" alt="BlueWave Banner" width="100%"/>

<br/>
<br/>

# 🌊 BlueWave

### AI-Powered Ocean Safety & Pollution Intelligence Platform

*A field-level app + AI command center that guides fishermen, reports marine threats, and reroutes boats — even offline.*

<br/>

[![Made with React Native](https://img.shields.io/badge/Mobile-React%20Native-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev)
[![Made with FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Made with YOLOv8](https://img.shields.io/badge/AI-YOLOv8-FF6F00?style=for-the-badge&logo=pytorch&logoColor=white)](https://ultralytics.com)
[![Made with ESP32](https://img.shields.io/badge/IoT-ESP32-E7352C?style=for-the-badge&logo=espressif&logoColor=white)](https://www.espressif.com)
[![Hackathon](https://img.shields.io/badge/Team-AYUDHAM-0078D4?style=for-the-badge)](.)

</div>

---

## 👥 Team

| Field | Details |
|-------|---------|
| **Project** | BlueWave |
| **Track** | Ocean Safety & Environmental Intelligence |

---

## 🌍 Problem Statement

Fishermen and maritime workers face daily life-threatening gaps in ocean intelligence:

- 🚫 **No real-time marine risk alerts** — vessels enter polluted or restricted waters unknowingly
- ☠️ **Pollution spreads** before authorities can respond or intercept
- 🛢️ **Illegal dumping and oil patches** go unreported for days
- 📡 **Weak connectivity** in ocean zones cuts off emergency communication
- 🐠 **Overfishing and vessel congestion** quietly destroy marine ecosystems

> Fishermen need more than a map. They need an intelligent ocean co-pilot.

---

## 💡 Solution

**BlueWave** is a unified, four-layer platform that brings AI-driven marine intelligence directly to fishermen, authorities, and field operators.

```
 🐟 Fisherman in Boat          🏢 Authority Dashboard         🤖 AI Engine              📡 IoT Node
 ┌─────────────────────┐       ┌─────────────────────┐        ┌─────────────────────┐   ┌──────────────────┐
 │  BlueWave Mobile    │──────▶│  Command Center     │◀────── │  Scanner AI         │   │  ESP32 Monitor   │
 │  · Safe routing     │       │  · Live overlays    │        │  · Oil spill detect │   │  · Waste levels  │
 │  · Pollution report │       │  · Zone control     │        │  · Ocean trash AI   │   │  · Freq tracking │
 │  · SOS beacon       │       │  · Vessel heatmap   │        │  · Ghost net vision │   │  · LCD display   │
 │  · Offline LoRa     │       │  · Emergency reroute│        │  · Drift simulation │   │  · Serial output │
 └─────────────────────┘       └─────────────────────┘        └─────────────────────┘   └──────────────────┘
```

---

## 📸 Screenshots

### 📱 Mobile App — BlueWave Mobile

<div align="center">
<img src="Assets/1.png" alt="Mobile App Screenshot" width="30%"/>
</div>

> *Fishermen navigation, smart routing, pollution reporting, offline SOS beacon*

---

### 🖥️ Web Dashboard — BlueWave Command Center

<div align="center">
<img src="Assets/2.png" alt="Web Dashboard Screenshot" width="80%"/>
</div>

> *Authority zone control, vessel heatmaps, Digital Twin view, real-time pollution overlays*

---

### 🤖 Scanner AI — Marine Intelligence Core

<div align="center">
<img src="Assets/3.png" alt="Scanner AI Screenshot" width="80%"/>
</div>

> *YOLOv8-powered detection of oil spills, ocean trash, ghost nets, and floating waste*

---

### 📡 IoT Node — Coastal Waste Monitor

<div align="center">
<img src="Assets/4.png" alt="IoT Screenshot" width="80%"/>
</div>

> *ESP32 + ultrasonic sensor tracking coastal waste accumulation levels in real-time*

---

## 🏗️ Architecture Overview

<div align="center">
<img src="Assets/5.png" alt="Architecture Diagram" width="90%"/>
</div>

---

## 🧰 Tech Stack

### 📱 Mobile App (`/app`)

> Built as a cross-platform offline-friendly mobile application for fishermen in the field.

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | React Native | Single codebase for Android & iOS with native UI |
| **Language** | TypeScript | Type-safe, scalable code across all screens |
| **Tooling** | Expo SDK 54 | Fast development, device testing, native APIs |
| **Navigation** | React Navigation | Screen flows — maps, SOS, reporting, rewards |
| **State** | Zustand | Lightweight, predictable global state |
| **Persistence** | AsyncStorage | Offline-safe local storage for queued reports |
| **Maps** | react-native-maps | Marine map experience, overlays, route views |
| **Location** | expo-location | Live coordinates for routing & SOS payloads |
| **Media** | expo-image-picker, expo-camera | Evidence capture during field reporting |
| **UI** | expo-blur, expo-linear-gradient, react-native-svg | Glassmorphism-style premium interface |
| **Marine Data** | Open-Meteo Marine API | Live marine & weather alerts for routing |
| **SOS Backend** | FastAPI | Receives, stores, and escalates emergency events |

---

### 🖥️ Web Dashboard (`/website`)

> A maritime intelligence command center for authorities and ocean safety operators.

**Frontend**

| Technology | Purpose |
|-----------|---------|
| React 19 | UI for landing page, dashboard, and Digital Twin |
| Vite | Fast build tooling and dev server |
| Tailwind CSS | Utility-first premium glassmorphism styling |
| Framer Motion | Animations, transitions, micro-interactions |
| Zustand | Shared client-side state management |
| Leaflet + React Leaflet | Maps — ship markers, pollution zones, route trails |
| leaflet.heat | Heatmap overlays for traffic/pollution density |
| Lucide React | Icon system across dashboard interfaces |
| Recharts | Analytics — risk over time, route efficiency, traffic |

**Backend**

| Technology | Purpose |
|-----------|---------|
| Python 3.11+ | Simulation, routing, alert logic, geospatial ops |
| FastAPI | High-performance API layer with OpenAPI docs |
| Pydantic v2 | Request/response schemas and typed contracts |
| Uvicorn | ASGI server for running FastAPI |
| Haversine | Vessel radius filtering & proximity decisions |

**Geospatial & Simulation Engine**

| Feature | Description |
|---------|-------------|
| Custom Route Engine | Pollution-zone intersection, alternate routing, safest-path comparison |
| Digital Twin Analytics | Vessel filtering, overfishing detection, traffic density, hotspot merging |
| OpenWeather API | Live wind data for the Digital Twin environment layer |
| Nominatim / OSM | Geocoding place names to coordinates |
| AIS / Vessel APIs | Provider-based vessel fetching with mock fallback |

**Architecture**
```
app/
├── api/        → API routes
├── core/       → Configuration
├── models/     → Request/response schemas
├── services/   → Business logic
└── utils/      → Scoring & geospatial helpers
```

---

### 🤖 Scanner AI (`/scanner-ai`)

> YOLOv8-powered computer vision system for detecting marine pollution and ocean waste.

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Language** | Python 3.x | Core language across all modules |
| **AI Model** | Ultralytics YOLOv8 | Oil spill & ocean trash object detection |
| **Deep Learning** | PyTorch | GPU-accelerated model inference |
| **Computer Vision** | OpenCV (cv2) | Image processing, annotation, webcam, heatmaps |
| **Image Handling** | Pillow (PIL) | Upload handling and NumPy conversion |
| **UI** | Streamlit | Interactive dashboards for detection results |
| **HTTP Server** | Python http.server | Multi-threaded server for live detection API |
| **Data** | NumPy, Pandas | Array ops, class breakdowns, and analytics |
| **Utilities** | json, csv, yaml, pathlib, argparse | Config, logging, CLI, dataset management |

**Detection Capabilities**

- 🛢️ Oil spill detection with signature enhancement
- 🗑️ Ocean trash classification and heatmap generation
- 👻 Ghost net and floating debris identification
- 🐟 Dead fish and foam anomaly detection
- 📊 Class-breakdown reporting and folder-level summaries

---

### 📡 IoT Node (`/iot`)

> ESP32-based coastal waste monitoring station with real-time LCD display and serial graphing.

**Hardware**

| Component | Role |
|----------|------|
| ESP32 | Main microcontroller — logic, processing, communication |
| HC-SR04 Ultrasonic Sensor | Measures waste level via distance (cm) |
| 16×2 LCD (I2C) | Displays real-time distance & event frequency |
| Jumper Wires (F-M) | Electrical connections |
| USB Cable | Power and data transfer |

**Software**

| Layer | Technology | Details |
|-------|-----------|---------|
| IDE | Arduino IDE | Code development and flashing |
| Language | C/C++ (Arduino) | Embedded firmware |
| Communication | UART / Serial | 115200 baud — data transfer to system |
| Visualization | Arduino Serial Plotter | Real-time trend graphs |
| Libraries | `Wire.h`, `LiquidCrystal_I2C.h` | I2C and LCD control |

**System Flow**
```
Ultrasonic Sensor → ESP32 → Processing → LCD Display
                                       ↘ Serial Output → Real-time Graph
```

---

## 🚀 How to Run

### 📱 Mobile App (`/app`)

```bash
# Navigate to the app folder
cd app

# Install dependencies
npm install

# Run on Android
npx expo run:android

# Run on iOS
npx expo run:ios

# Start Expo dev server
npx expo start
```

> **Requirements:** Node.js 18+, Expo CLI, Android Studio or Xcode

---

### 🖥️ Web Dashboard (`/website`)

```bash
# Navigate to the website folder
cd website

# Install frontend dependencies
npm install

# Run frontend dev server
npm run dev

# --- In a separate terminal ---

# Install backend dependencies
pip install -r requirements.txt

# Start FastAPI backend
npm run dev:api
# or directly:
uvicorn app.main:app --reload --port 8000
```

> **Requirements:** Node.js 18+, Python 3.11+

**Env setup:** Create a `.env` file in `/website`:
```env
OPENWEATHER_API_KEY=your_key_here
VITE_API_BASE_URL=http://localhost:8000
```

---

### 🤖 Scanner AI (`/scanner-ai`)

```bash
# Navigate to the scanner-ai folder
cd scanner-ai

# Create a virtual environment
python -m venv venv
source venv/bin/activate       # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the Streamlit detection dashboard (Oil Spill)
streamlit run oil_spill/app.py

# Run the Streamlit detection dashboard (Ocean Trash)
streamlit run ocean_trash/app.py

# Run live webcam detection
python main.py --source 0

# Run detection on an image/video file
python detect.py --source path/to/file.jpg
```

> **Requirements:** Python 3.8+, CUDA-compatible GPU (optional but recommended)

---

### 📡 IoT Node (`/iot`)

**Hardware Setup:**
```
ESP32 Pin  →  Component
GPIO 5     →  HC-SR04 TRIG
GPIO 18    →  HC-SR04 ECHO
SDA (21)   →  LCD SDA
SCL (22)   →  LCD SCL
3.3V       →  VCC (Sensor + LCD)
GND        →  GND (Sensor + LCD)
```

**Flashing the Firmware:**

1. Open `iot/firmware.ino` in **Arduino IDE**
2. Install required libraries via Library Manager:
   - `LiquidCrystal I2C` by Frank de Brabander
3. Select Board: **ESP32 Dev Module**
4. Select the correct COM port
5. Click **Upload**

**Monitoring Output:**
```bash
# Open Arduino Serial Monitor at baud rate:
115200

# Or open Arduino Serial Plotter for real-time graph visualization
```

---

## 📁 Project Structure

```
bluewave/
├── 📱 app/                     # React Native mobile application
│   ├── src/
│   │   ├── screens/            # Map, SOS, Report, Rewards
│   │   ├── services/           # API, Location, Storage
│   │   └── store/              # Zustand state management
│   └── package.json
│
├── 🖥️ website/                 # React + FastAPI web dashboard
│   ├── frontend/
│   │   ├── src/
│   │   │   ├── components/     # UI components
│   │   │   ├── pages/          # Dashboard, Digital Twin, Landing
│   │   │   └── store/          # Zustand client state
│   │   └── package.json
│   └── backend/
│       └── app/
│           ├── api/            # FastAPI route handlers
│           ├── core/           # Config
│           ├── models/         # Pydantic schemas
│           ├── services/       # Business logic
│           └── utils/          # Haversine, geospatial helpers
│
├── 🤖 scanner-ai/              # YOLOv8 marine detection engine
│   ├── oil_spill/              # Oil spill detection module
│   │   ├── app.py              # Streamlit UI
│   │   ├── detect.py           # Inference script
│   │   ├── train.py            # Model training
│   │   └── utils.py            # Enhancement helpers
│   └── ocean_trash/            # Ocean trash detection module
│       ├── app.py              # Streamlit UI
│       ├── detect.py           # Inference script
│       └── utils.py            # Heatmap, class summary
│
└── 📡 iot/                     # ESP32 coastal waste monitor
    ├── firmware.ino            # Arduino sketch
    └── README.md               # Hardware setup guide
```

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| 🗺️ **Safe Route Optimization** | AI routes vessels around pollution, restricted zones, and high-traffic areas |
| 🌊 **Waste Drift Simulation** | Predicts where pollution travels 6–24 hrs using NOAA currents + wind |
| 🛢️ **Pollution Vision AI** | Detects oil spills, ocean trash, ghost nets, and foam anomalies |
| 🚢 **Vessel Risk Intelligence** | Ship density heatmap, suspicious stop detection, illegal dumping probability |
| 📡 **LoRa Offline Network** | Boat-to-boat relay mesh for SOS and alerts without internet |
| 🆘 **SOS Emergency Beacon** | One-tap emergency mode with GPS payload sent to authorities |
| 📊 **Digital Twin Dashboard** | Real-time marine intelligence map for authority monitoring |
| 📡 **IoT Waste Monitoring** | Coastal nodes tracking waste accumulation with frequency analytics |

---

<div align="center">

*Protecting our oceans — one data point at a time.*

</div>
