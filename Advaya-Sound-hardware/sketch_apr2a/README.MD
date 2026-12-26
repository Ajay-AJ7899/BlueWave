# 🌊 Smart Floating Waste Barrier Monitor

A low-cost, real-time environmental monitoring system that simulates waste accumulation near marine barriers and estimates ecosystem stress using distance sensing and activity frequency.

---

## 🚀 Overview

This project uses an **ESP32**, **ultrasonic sensor (HC-SR04)**, and an **I2C LCD** to:

- Measure **distance** (simulating waste accumulation)
- Calculate **frequency (events/sec)** (environmental activity/disturbance)
- Display real-time data on **LCD**
- Visualize trends using **Arduino Serial Plotter**

---

## 💡 Core Concept

> As waste accumulates, distance decreases.  
> As activity increases, frequency increases.

Together, these indicate **environmental stress levels** affecting marine ecosystems like coral reefs.

---

## 🧰 Hardware Used

- **ESP32** – Main microcontroller (processing unit)
- **HC-SR04 Ultrasonic Sensor** – Measures distance (waste level)
- **16×2 LCD (I2C)** – Displays real-time output
- **Jumper Wires (Female–Male)** – Connections
- **USB Cable** – Power + data transfer

---

## ⚙️ Pin Configuration

| Component | ESP32 Pin |
|----------|----------|
| TRIG     | GPIO 5   |
| ECHO     | GPIO 18  |
| SDA (LCD)| GPIO 21  |
| SCL (LCD)| GPIO 22  |
| VCC      | 5V       |
| GND      | GND      |

---

## 💻 Tech Stack

### 🔹 Embedded System
- **Arduino IDE**
- **C/C++ (Arduino Framework)**

### 🔹 Communication
- **Serial Communication (UART)**
- Baud Rate: `115200`

### 🔹 Visualization
- **Serial Monitor** → Text output  
- **Serial Plotter** → Real-time graph  

### 🔹 Libraries
- `Wire.h` → I2C communication  
- `LiquidCrystal_I2C.h` → LCD control  

---

## 🧠 System Flow
