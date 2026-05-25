# AegisSurv AI | College Weapon Surveillance & Detection System
## 📘 Comprehensive Project User Guide

AegisSurv AI is an advanced, high-precision computer vision surveillance platform tailored for college campuses. It utilizes pre-trained YOLOv8 convolutional neural networks to identify firearms in real-time, trigger audio alarms, and generate security logging statistics.

This guide provides a comprehensive manual covering the system architecture, features, operations, and deployment procedures for your college project presentation.

---

## 📋 Table of Contents
1. [Project Overview & Key Features](#1-project-overview--key-features)
2. [System Requirements](#2-system-requirements)
3. [Quick Start & Setup Instructions](#3-quick-start--setup-instructions)
4. [Dashboard Operations Manual](#4-dashboard-operations-manual)
   - [A. Surveillance Monitor (Webcam & Sim Feeds)](#a-surveillance-monitor-webcam--sim-feeds)
   - [B. Threat Analytics (Static File Classifier)](#b-threat-analytics-static-file-classifier)
   - [C. Security Logs & Reports (Incident Database)](#c-security-logs--reports-incident-database)
   - [D. System Configs (Calibration & Thresholds)](#d-system-configs-calibration--thresholds)
5. [Under-the-Hood Technical Pipeline](#5-under-the-hood-technical-pipeline)
6. [Troubleshooting & Calibration](#6-troubleshooting--calibration)

---

## 1. Project Overview & Key Features

AegisSurv AI combines a robust, lightweight **Python computer vision backend** with a **state-of-the-art cyberpunk glassmorphism web console**. It addresses the critical requirement of rapid threat identification and response dispatch on modern educational campuses.

### 🌟 Key Highlights:
* **Zero Training Required:** Pre-trained YOLOv8 weights are automatically downloaded from Hugging Face on the first startup.
* **Double-Engine Alarm:** Plays customizable audio siren warnings and synthesizes AI voices announcing the exact location of threats (e.g., *"Attention! Firearm detected in Library!"*).
* **Multi-Format Processing:** Performs live streaming analysis via web cameras, as well as uploading static image files and full-length surveillance videos.
* **Exportable Security Database:** Stores chronological logs of threats and enables single-click export to CSV spreadsheet files.
* **Stunning Design Aesthetics:** Designed with premium translucent glassmorphism panels, glowing neon alerts, dynamic charts, and micro-interactions that look exceptionally professional for university projects.

---

## 2. System Requirements

* **Operating System:** Windows 10/11, macOS, or Linux.
* **Python Engine:** Python 3.8 to Python 3.12 (optimized for CPU/GPU).
* **Browser:** Any modern HTML5 browser (Google Chrome, Microsoft Edge, Mozilla Firefox).
* **Input Device:** standard integrated or USB external HD Webcam.
* **Core Libraries:** FastAPI, PyTorch (CPU or CUDA), Ultralytics YOLOv8, OpenCV.

---

## 3. Quick Start & Setup Instructions

### Step 1: Open the Project Directory
Navigate into the workspace folder containing the project files:
```powershell
cd "c:\Users\muzam\OneDrive\Desktop\gun detector"
```

### Step 2: Activate the Virtual Environment
Activate the pre-configured `.venv` environment (which isolates all required libraries):
* **Windows (PowerShell):**
  ```powershell
  .venv\Scripts\activate
  ```
* **Windows (Command Prompt):**
  ```cmd
  .venv\Scripts\activate.bat
  ```
* **macOS / Linux:**
  ```bash
  source .venv/bin/activate
  ```

### Step 3: Launch the AI Surveillance Server
Start the application with a single command:
```powershell
python main.py
```
On the initial startup, the backend automatically downloads the YOLOv8 firearm weights (`~6MB`) from Hugging Face. Uvicorn will then serve the application on:
👉 **`http://127.0.0.1:8000`**

---

## 4. Dashboard Operations Manual

Once the browser opens `http://127.0.0.1:8000`, you will enter the **AegisSurv AI Control Center**:

```
+------------------------------------------------------------+
|  AEGIS SURV AI   |  Campus Real-Time Surveillance [LIVE]   |
|------------------+-----------------------------------------|
|  [ ] Surveillance|  +-----------------------------------+  |
|  [ ] Upload      |  |                                   |  |
|  [ ] Logs        |  |        [ WEB CAMERA STAGE ]       |  |
|  [ ] Configs     |  |                                   |  |
|                  |  +-----------------------------------+  |
|                  |  Disconnect  |  AI Threshold: [====]40% |  |
+------------------------------------------------------------+
```

### A. Surveillance Monitor (Webcam & Sim Feeds)
* **Start Live Feed:** On Camera 01 (Main Gateway), click **Start AI Surveillance**. Grant browser permissions for the webcam.
* **Webcam Frame Scanning:** The browser captures video frames, downscales them to `640x480` for CPU efficiency, and uploads them to the FastAPI pipeline. If a firearm is placed before the lens, a red bounding box anchors around it.
* **Visual Emergency Flash:** A threat active trigger covers the browser frame in a pulsing red border overlay and sounds the siren/voice alarms.
* **Camera Switching Grid:** Click on **CAM 02 (Library)**, **CAM 03 (Admin Block)**, or **CAM 04 (Cafeteria)** to switch panels. Since these are remote simulated nodes, they display simulated standby feeds. Click the **Simulate Weapon Trigger** button to test the alert alarms.

### B. Threat Analytics (Static File Classifier)
* **Drag-and-Drop Dropzone:** Go to the **Threat Analytics** tab. Click the dropzone or drag a local image or video file directly onto it.
* **Confidence Adjuster:** Slide the Verification Sensitivity slider to set the confidence cutoff limit (default is 40%).
* **Verification Scan:** Click **Process Asset**.
  - **For Images:** Renders the annotated outcome with a green checkmark pill (Secure) or a red threat pill (Threat Found) detailing box metrics.
  - **For Videos:** Scans the clip frame-by-frame, processes threat vectors, and compiles a complete downloadable `.mp4` video with bounding boxes drawn over detected weapons.

### C. Security Logs & Reports (Incident Database)
* **Chronological Ledger:** Displays a list of logged incident alerts with ID, timestamp, camera node, threat type, confidence scale, and dispatch severity (High/Low).
* **Live Search:** Type a keyword (like a camera location or incident number) to search logs instantaneously.
* **Log Purging:** Click **Clear History** to wipe the active log session.
* **CSV Reporting:** Click **Export Report (CSV)** to instantly download a spreadsheet summary of surveillance incidents.

### D. System Configs (Calibration & Thresholds)
* **Voice Alert Styles:** Select between synthesized AI speech warnings, standard sirens, or high-frequency beep sequences.
* **Profile Customization:** Modify the campus/school profile name.
* **Alarm Cooldowns:** Adjust the alert cooldown (default is 5 seconds) to prevent the vocal alarms from speaking repetitively on every single frame.
* **Recalibrate Lens:** Simulation tool to demonstrate system camera focus calibrations.

---

## 5. Under-the-Hood Technical Pipeline

AegisSurv AI processes frames using a multi-layered software architecture:

```
+----------------+      JPEG Base64      +-------------------+
| Browser Client | --------------------> |   FastAPI API     |
| (Webcam/Files) | <-------------------- |   (python backend)|
+----------------+      Annotated        +-------------------+
                             Base64                |
                                                   v
                                         +-------------------+
                                         |   Ultralytics     |
                                         |   YOLOv8 Engine   |
                                         +-------------------+
                                                   |
                                                   v
                                         +-------------------+
                                         | Hugging Face Model|
                                         | (firearm_weights) |
                                         +-------------------+
```

1. **Client Frame Grabbing:** Web camera images are captured using `HTML5 Canvas` at ~13 frames per second.
2. **REST base64 Encoding:** Canvas frames are converted to compressed JPEG base64 strings and transmitted via POST HTTP queries to `/api/detect-frame`.
3. **Inference Pipeline:** FastAPI decodes the base64 string back into a NumPy array, passes it to the `YOLOv8` PyTorch core, and calculates bounding box boundaries and classification scores.
4. **Drawing Annotations:** OpenCV paints a heavy red rectangle around the firearm, appends the class name, and encodes the frame back to base64.
5. **HUD Rendering:** The browser displays the processed frame and handles alarm sirens using the browser's native **Web Audio API** and **Web Speech API** synthesizer.

---

## 6. Troubleshooting & Calibration

### 🔴 Problem: Weight Download Fails (404/Network Error)
* **Fix:** Verify you are connected to the Internet. The model URL is pointing to the official Hugging Face LFS CDN. If your network blocks Hugging Face, copy the file `weights/firearm_detection.pt` from an external USB drive into the project's `weights` folder inside your directory.

### 🔴 Problem: Camera Feed Inactive (Webcam doesn't start)
* **Fix:** Make sure no other application (Zoom, Teams, Discord) is currently using your camera. Grant site permissions to `http://127.0.0.1:8000` inside your browser settings tab.

### 🔴 Problem: Slow FPS (Staggered frame analysis)
* **Fix:** Frame processing is optimized for standard dual-core CPUs. If FPS is lagging:
  - Close background CPU-intensive processes.
  - Slide the AI Surveillance Threshold higher to bypass weak detections.
  - Go to your settings menu and plug in a USB power charger (if running on a laptop) to enable hardware CPU boosts.
