<img width="2752" height="1536" alt="Gemini_Generated_Image_74l4o374l4o374l4" src="https://github.com/user-attachments/assets/35baa8b7-cff6-441e-a5ee-948095770969" /># 3D-ROCK v2.0 — Open-Source AI 3D Generator & PBR Showroom Studio

<img width="2752" height="1536" alt="Gemini_Generated_Image_74l4o374l4o374l4" src="https://github.com/user-attachments/assets/5ee1a58c-cd92-4942-b676-5be1ea19e827" />
<img width="2752" height="1536" alt="Gemini_Generated_Image_74l4o374l4o374l4(1)" src="https://github.com/user-attachments/assets/349a4f1f-772b-491b-b483-7397390a2129" />
<img width="2752" height="1536" alt="Gemini_Generated_Image_74l4o374l4o374l4(2)" src="https://github.com/user-attachments/assets/603f8376-b7ae-4c14-a3af-276e35d6a53a" />


## 3D-ROCK v2.0.0 — Initial Public Release (MIT)

We are excited to launch **3D-ROCK v2.0**, a 100% MIT-licensed, open-source AI 3D Generator and Real-Time WebGL PBR Studio designed for every tier of hardware.

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![React 18](https://img.shields.io/badge/React-18-61dafb.svg)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-r170-000000.svg)](https://threejs.org/)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10+-3776ab.svg)](https://www.python.org/)

**3D-ROCK v2.0** is an independent, **100% MIT-licensed** open-source 3D creation studio that combines **2-Stage Text-to-3D (`SDXL-Turbo`)**, **Image / Multi-View-to-3D (1–6 angles)**, **Automatic Hardware Detection**, **1-Click Private Vault Model Installation**, and a **Real-Time WebGL PBR Showroom**—engineered for everyone from high-end RTX workstations to mid-range laptops (RTX 3050 + 12GB RAM) and low-end CPU-only PCs.

> **Developer & System Architect by Rory Prayana** and **powered by Gemini Neon**.

---

## Core Features

* **2-Stage Text-to-3D (`SDXL-Turbo` → 3D Engine):** Turns text prompts into a clean white-background studio concept preview (4 fast steps), automatically flushes GPU VRAM, then feeds the concept into your selected 3D engine to output a grounded `.GLB` mesh.
* **Image & Multi-View-to-3D (1–6 Angles):** Upload Front, Back, Left, Right, Top, or Bottom views with automatic `rembg` background removal and Y=0.000m auto-grounding.
* **Automatic Hardware Scanner & 4-Engine Advisor:** Detects your exact GPU, VRAM, System RAM, CPU cores, and free SSD space, then labels **TripoSR**, **Hunyuan3D-2mini (`mmgp`)**, **TripoSG**, and **Microsoft TRELLIS** as `BEST MATCH`, `LOW-VRAM READY`, `CPU MODE`, or `TOO HEAVY`.
* **Private App-Exclusive Vault (`.rock_vault/`):** Locks all Python virtual environments, repositories, and Hugging Face model weights exclusively inside `.rock_vault/` with session token verification (`X-Rock-Token`) and localhost-only binding (`127.0.0.1`). Zero conflicts with global Python or other AI tools.
* **Generation Timeout Guard & Live Stopwatch:** Displays 4-stage progress, live elapsed timer, configurable timeout limits (`60s`–`15m`), and a 1-click **Cancel & Flush VRAM** button that terminates the entire subprocess tree cleanly.
* **Real-Time WebGL PBR Showroom:** 5 procedural 360-degree HDRIs (`PMREMGenerator`), `ACESFilmicToneMapping`, `PCFSoftShadowMap`, `UnrealBloomPass`, per-node PBR editor (Clearcoat, Glass Transmission, Iridescence, Sheen, LED Emissive, Paint Flake & Carbon Fiber micro-normals), and `.GLB` / `.OBJ` / HD `.PNG` exports.
* **Built for Low-End & CPU-Only Laptops:** Automatically enables **CPU Thread-Guard** (`cores - 1`) + adaptive Marching Cubes resolution (`128`), or lets you offload generation for free via the included **Google Colab T4 GPU Notebook** (`3D-ROCK_Free_T4_Colab.ipynb`).

---

## Prerequisites (Install Before Running)

| Software | Requirement | Official Download | Verify |
| :--- | :--- | :--- | :--- |
| **Node.js (v18+ / v20 LTS)** | Required (Web Studio UI) | https://nodejs.org/ | `node --version` |
| **Python 3.10 or 3.11** | Required for Local AI Vault *(Check "Add Python to PATH" on Windows)* | https://www.python.org/downloads/ | `python --version` |
| **Git** | Required for 1-click engine cloning | https://git-scm.com/downloads | `git --version` |
| **NVIDIA GPU Driver (Latest)** | Optional (Required for CUDA GPU acceleration) | https://www.nvidia.com/Download/index.aspx | `nvidia-smi` |

> **Recommended Windows 11 Tip for 12GB RAM + RTX 3050 (Hunyuan3D `mmgp`):**
> Set a Windows SSD Pagefile of `16384 MB` – `24576 MB` (*Settings → System → About → Advanced system settings → Performance → Virtual Memory*) to keep Low-VRAM RAM offloading rock-solid.

---

## Installation & Quick Start

### Option A — One-Click Launchers (Recommended)
* **Windows 11 / 10:** Double-click `start_windows.bat`
* **macOS / Linux:**
  ```bash
  chmod +x start_unix.sh
  ./start_unix.sh
  ```

### Option B — Manual Two-Terminal Setup
1. **Terminal 1 (Start Local AI Vault Manager — zero pip install needed):**
   ```bash
   python rock_manager.py
   ```
2. **Terminal 2 (Start 3D-ROCK Web Studio):**
   ```bash
   npm install
   npm run dev
   ```
3. Open **`http://localhost:5173`** in your browser, click **AI Engine & Spec**, and install your recommended engine into `.rock_vault/`.

---

## Hardware Compatibility Matrix

| Hardware Profile | Recommended Local Engine | Typical Time | Notes |
| :--- | :--- | :--- | :--- |
| **RTX 3090 / 4080 / 4090 (16–24GB VRAM)** | Microsoft TRELLIS / Hunyuan3D / TripoSG | ~15–45 sec | Full CUDA FP16 speed |
| **RTX 3050 / 3060 (4–8GB VRAM, 12GB RAM)** | **TripoSR** *(Fast)* & **Hunyuan3D-2mini `mmgp`** *(High Detail)* | ~10–25 sec / ~50–120 sec | Auto Low-VRAM & SDXL-Turbo VRAM Flush |
| **Low-End / CPU-Only Laptop (0GB VRAM)** | **TripoSR (CPU Thread-Guard)** or **Free Colab T4** | ~3–7 min *(CPU)* / ~15–30 sec *(Colab)* | Leaves 1 CPU core free so OS never hangs |

---

3D-ROCK/
├── src/
│   ├── App.jsx                   # Complete 3D-ROCK v2.0 React + Three.js PBR Studio
│   ├── main.jsx                  # React entry point
│   └── index.css                 # Styling & Gemini Neon accent theme
├── rock_manager.py               # Zero-dependency Hardware Scanner, Private Vault & AI Worker Manager
├── 3D-ROCK_Free_T4_Colab.ipynb   # Free Google Colab T4 GPU cloud backend notebook
├── start_windows.bat             # Windows one-click launcher
├── start_unix.sh                 # macOS / Linux one-click launcher
├── package.json                  # Frontend dependencies (MIT)
├── vite.config.js                # Vite configuration
├── index.html                    # HTML entry point
├── .gitignore                    # Excludes node_modules/ and .rock_vault/
├── LICENSE                       # MIT License
└── README.md                     # Documentation

## License & Credits

Licensed under the **MIT License** (100% free from GPL copyleft).

* **Developer & System Architect:** **Rory Prayana (`RORYROCKINLAND`)**
  * Instagram: [@roryrockinland](https://instagram.com/roryrockinland)
  * Email: [roryjnr181@gmail.com](mailto:roryjnr181@gmail.com)
* **AI Architecture & Engineering:** Powered by **Gemini Neon**
