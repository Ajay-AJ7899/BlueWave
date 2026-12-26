   # Team Ayudham - Marine Intelligence Detection System 🌊🛡️

   Welcome to the **Team Ayudham** Marine Intelligence repository. This system provides a production-grade, real-time AI computer vision pipeline designed specifically to combat ocean pollution by predicting, detecting, and tracking **Oil Spills** and **Ocean Plastics**.

   It seamlessly integrates a unified dual-YOLOv8 inference engine with a beautifully designed, low-latency web application dashboard.

   ---

   ## 🎥 Demo Video

   ## 🎥 Demo Video

   [📽️ **Click here to watch the full Demo Video on Google Drive**](https://drive.google.com/file/d/1Q2dMd5gWUR8wz5Or4N1KkwzgcCFM6ttZ/view?usp=sharing)

   ---

   ## 📸 Web Interface Previews

   ![Landing Page Preview](assets/landing_page.png)
   > *The immersive initial cinematic landing page.*

   ![Dashboard Session Active](assets/dashboard_active.png)
   > *The operational command center displaying real-time telemetry and annotated MJPEG camera feeds.*

   ![Live Model Inference](assets/dashboard_inference.png)
   > *Live AI Object Detection overlay tracking Ocean Plastic and processing hardware execution modes.*

   ---

   ## 🚀 Key Features

   * **Dual-Target YOLOv8 Inferencing**: Automatically runs and merges detections from two independent models (Oil Spill & Ocean Trash) simultaneously using non-maximum suppression (NMS).
   * **Live MJPEG Web Streaming**: Captures video (USB & DirectShow APIs), calculates bounds, and serves high-framerate MJPEG streams instantly to the web frontend.
   * **Premium Telemetry Interface**: Built natively into the `app.html` frontend with glassmorphism CSS, offering live stats including backend FPS, current compute mode (CPU/GPU), and active sessions.
   * **Hardware Accelerated**: Automatically checks for CUDA devices and runs in half-precision (FP16) when a GPU is detected for maximum real-world frame rates.
   * **Smart Alerting & Snapshotting**: Automatically records screenshots of detections into the `captures/` folder alongside timestamped `.jsonl` telemetry logs.

   ---

   ## 🛠️ Installation & Usage

   ### Prerequisites
   * Python 3.9+
   * Environment capable of YOLOv8 and PyTorch execution
   * Connected webcam device (index `0` by default)

   ### Setup Instructions

   1. **Clone the repository:**
      ```bash
      git clone https://github.com/AdvayaBGSCET/team-ayudham.git
      cd team-ayudham
      ```

   2. **Install the dependencies:**
      ```bash
      pip install -r requirements.txt
      ```

   3. **Start the Web Application:**
      ```bash
      python webapp.py
      ```

   4. **Open the Dashboard:** The terminal will display the active URL (usually `http://127.0.0.1:9000/`). Wait for it to boot and open it in Google Chrome or Edge. Ensure you click **Start Detection** to engage the webcam sensor.

   ---

   ## 🔌 API Endpoints
   The backend Python HTTP server exposes RESTful operations without the bloat of larger frameworks:
   * `POST /api/start` : Loads the `.pt` models into VRAM and activates the webcam.
   * `POST /api/stop` : Disconnects the camera stream and idles the session.
   * `GET /api/status` : Polls live payload data including current frame count and FPS.
   * `GET /api/stream` : Streams the continuous `multipart/x-mixed-replace` annotated camera feed.
   * `GET /api/frame` : Retrieves the most recently active snapshot if streaming lags.

   ## 📁 Repository Structure
   * `webapp.py` — The core multithreaded backend and HTTP router.
   * `main.py` — Raw inference handlers and ModelRunner initialization.
   * `index.html` & `app.html` — The luxury-grade frontend interfaces.
   * `styles.css` & `script.js` — Client-side polling logic and responsive grid architectures. 
   * `/utils` — Tools for bounding box filtering, hardware detection, tracking mechanisms.

   ---
   Built with 💙 by **Team Ayudham** inside Advaya BGSCET, bridging the gap between cutting-edge AI and critical environmental protection.
