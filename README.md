<div align="center">

# 3D-ROCK v2.0
### Open-Source AI 3D Generator & Real-Time WebGL PBR Studio

<img width="2752" height="1536" alt="Gemini_Generated_Image_74l4o374l4o374l4" src="https://github.com/user-attachments/assets/5ee1a58c-cd92-4942-b676-5be1ea19e827" />
<img width="2752" height="1536" alt="Gemini_Generated_Image_74l4o374l4o374l4(1)" src="https://github.com/user-attachments/assets/349a4f1f-772b-491b-b483-7397390a2129" />
<img width="2752" height="1536" alt="Gemini_Generated_Image_74l4o374l4o374l4(2)" src="https://github.com/user-attachments/assets/603f8376-b7ae-4c14-a3af-276e35d6a53a" />

[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg?style=for-the-badge)](LICENSE)
[![React 18](https://img.shields.io/badge/React-18-61dafb.svg?style=for-the-badge&logo=react&logoColor=000)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-r170-000000.svg?style=for-the-badge&logo=threedotjs&logoColor=fff)](https://threejs.org/)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10+-3776ab.svg?style=for-the-badge&logo=python&logoColor=fff)](https://www.python.org/)
[![Zero GPL](https://img.shields.io/badge/Copyleft-Zero%20GPL-a855f7.svg?style=for-the-badge)](LICENSE)

**Generate realistic `.GLB` 3D models locally from text prompts or 1–6 reference photos, refine PBR materials in a real-time 360° HDRI WebGL showroom, and manage 4 open-source AI engines inside an isolated Private Vault.**

*Developer & System Architect by **Rory Prayana** and powered by **Gemini Neon***

</div>

---

## Overview

**3D-ROCK v2.0** is an independent, **100% MIT-licensed** AI 3D creation studio built for everyone—from high-end RTX workstations to mid-range gaming laptops (such as **Windows 11 + NVIDIA RTX 3050 + 12GB RAM**) and low-end CPU-only machines.

Unlike subscription-locked cloud platforms, **3D-ROCK** automatically scans your hardware, recommends the best open-source 3D model for your PC, downloads weights into an app-exclusive `.rock_vault/` directory, and renders the resulting `.GLB` immediately inside a real-time WebGL PBR showroom.

---

## Visual Walkthrough

### 1. Startup & Automatic Hardware Detection
Opens into a clean Blank 3D Showroom while `rock_manager.py` scans your OS, GPU, VRAM, System RAM, CPU threads, and free SSD space.

![3D-ROCK Startup and Hardware Detection](docs/screenshots/01-startup-showroom.png)

### 2. Offline AI Engine Installation (Private Vault `.rock_vault/`)
Download and install open-source 3D engines with 1 click inside an isolated virtual environment and cache—never conflicting with your global Python or other AI apps.

![3D-ROCK Private Vault Offline Model Download](docs/screenshots/02-offline-model-vault-download.png)

### 3. 2-Stage Text-to-3D & Multi-View Execution
Track 4-stage progress, live elapsed time, and VRAM usage with built-in Timeout Guard and instant cancellation, then inspect, edit PBR materials, and export `.GLB` / `.OBJ` / `.PNG`.

![3D-ROCK 3D Generation Execution](docs/screenshots/03-text-to-3d-execution.png)

---

## Key Features

- **2-Stage Text-to-3D (`SDXL-Turbo` → 3D Engine):** Synthesizes a clean 512×512 white-background studio concept in 4 fast steps, displays a live concept preview, strictly flushes GPU VRAM, and feeds it into your active 3D engine automatically.
- **Image & 6-Angle Multi-View-to-3D:** Upload Front, Back, Left, Right, Top, or Bottom views with automatic `rembg` background removal, centering, and `Y = 0.000m` auto-grounding.
- **Smart Hardware Auto-Scanner & 4-Engine Advisor:** Evaluates your GPU, VRAM, and RAM, labeling **TripoSR**, **Hunyuan3D-2mini (`mmgp`)**, **TripoSG**, and **Microsoft TRELLIS** as `BEST MATCH`, `LOW-VRAM READY`, `CPU MODE READY`, or `NEEDS 16GB+ VRAM`.
- **App-Exclusive Private Vault (`.rock_vault/`):** Isolates all Python `venv` environments, cloned repositories, and Hugging Face weights strictly inside `.rock_vault/`, secured with localhost-only binding (`127.0.0.1`) and session token validation (`X-Rock-Token`).
- **Generation Timeout Guard & Safe Cancellation:** Live 4-stage progress bar, stopwatch, configurable timeout (`60s` – `15m`), and 1-click **Cancel & Flush VRAM** that cleanly terminates the entire subprocess tree.
- **Real-Time WebGL PBR Showroom:**
  - 5 procedural 360° Studio HDRI environments (`PMREMGenerator`)
  - `ACESFilmicToneMapping`, `PCFSoftShadowMap`, and `UnrealBloomPass`
  - Per-node PBR material editor: *Clearcoat, Glass Transmission, Iridescence, Sheen, LED Emissive, Paint Flakes, and Carbon Fiber micro-normal maps*
  - Inspection modes: `Final PBR`, `Clay`, `Normals`, `Wireframe`
  - Direct exports: `.GLB` (glTF 2.0 Binary), `.OBJ`, and HD `.PNG` render snapshots
- **Low-End & CPU-Only Laptop Friendly:** Automatically activates **CPU Thread-Guard** (`cores - 1`) + adaptive Marching Cubes resolution (`128`), or connects seamlessly to the bundled **Free Google Colab T4 GPU Notebook** (`3D-ROCK_Free_T4_Colab.ipynb`).

---

## Hardware Compatibility Matrix

| System Tier | Recommended Engine | Typical Generation Time | Optimization Mode |
| :--- | :--- | :--- | :--- |
| **Workstation GPU** *(16–24GB VRAM — RTX 3090 / 4080 / 4090)* | Microsoft TRELLIS / Hunyuan3D / TripoSG | `~15 – 45s` | Full CUDA FP16 |
| **Mid-Range Laptop** *(4–8GB VRAM, 12GB RAM — RTX 3050 / 3060)* | **TripoSR** *(Fast)* & **Hunyuan3D-2mini `mmgp`** *(High Detail)* | `~10 – 25s` / `~50 – 120s` | `mmgp` Low-VRAM Offload + SDXL VRAM Flush |
| **Low-End / CPU-Only Laptop** *(0GB VRAM)* | **TripoSR (CPU Mode)** or **Free Colab T4** | `~3 – 7m` *(CPU)* / `~15 – 30s` *(Colab)* | CPU Thread-Guard (`cores - 1`) / Cloudflare Tunnel |

---

## Complete Manual Installation Guide

### Step 1: Install Required Prerequisites

Before cloning or running **3D-ROCK v2.0**, install the following tools on your machine:

| Software | Version | Official Download | Critical Setup Note |
| :--- | :--- | :--- | :--- |
| **Git** | Latest | https://git-scm.com/downloads | Use default options during setup. |
| **Node.js** | v18+ or v20 LTS | https://nodejs.org/ | Includes `npm` (required for React + Three.js + Vite). |
| **Python** | **3.10 or 3.11** *(Recommended)* | https://www.python.org/downloads/ | **Windows:** You MUST check **"Add Python to PATH"** on the first installer screen! |
| **NVIDIA GPU Driver** *(Optional)* | Latest Game Ready / Studio | https://www.nvidia.com/Download/index.aspx | Only needed if you have an NVIDIA GPU (e.g., RTX 3050 / 3060 / 4090). |

#### Verify Prerequisites in Your Terminal
Open **Command Prompt / PowerShell** (Windows) or **Terminal** (macOS/Linux) and run:

```bash
git --version
node --version
npm --version
python --version
```
*(On macOS/Linux, use `python3 --version` if `python` is not mapped.)*

If you have an NVIDIA GPU, verify CUDA driver visibility:
```bash
nvidia-smi
```

---

### Step 2: Download the Project from GitHub

Choose **Method A (Git Clone — Recommended)** or **Method B (Manual ZIP Download)**.

#### Method A: Clone Using Git (Recommended)
Replace `YOUR_USERNAME` with your GitHub username:

```bash
git clone https://github.com/YOUR_USERNAME/3D-ROCK.git
cd 3D-ROCK
```

#### Method B: Download ZIP Manually from GitHub
1. Click the green **`<> Code`** button on GitHub → select **`Download ZIP`**.
2. Extract the `.zip` archive to a clean folder path **without spaces or special characters** (for example: `D:\Projects\3D-ROCK` on Windows or `~/Projects/3D-ROCK` on macOS/Linux).
3. Open a terminal inside the extracted folder:
   ```bash
   cd D:\Projects\3D-ROCK
   ```

---

### Step 3: Install Frontend Dependencies (Web Studio)

Inside the `3D-ROCK` directory, install React, Three.js, Lucide, and Vite:

```bash
npm install
```
*(You only need to run `npm install` once, or whenever `package.json` is updated.)*

---

### Step 4: Start the Application

You can start **3D-ROCK v2.0** either manually with two terminals or using the one-click launchers.

#### Option A — Manual Two-Terminal Launch (Full Control)
1. **Terminal 1 — Start the Local AI Vault Manager** *(runs on Python standard library, zero external `pip` installs needed to start)*:
   * **Windows:**
     ```bash
     python rock_manager.py
     ```
   * **macOS / Linux:**
     ```bash
     python3 rock_manager.py
     ```
   Keep Terminal 1 open while using AI 3D generation (`http://127.0.0.1:8000`).

2. **Terminal 2 — Start the 3D-ROCK Web Studio:**
   ```bash
   npm run dev
   ```
   Open **`http://localhost:5173`** in your browser.

#### Option B — One-Click Launchers
* **Windows 10 / 11:** Double-click `start_windows.bat`
* **macOS / Linux:**
  ```bash
  chmod +x start_unix.sh
  ./start_unix.sh
  ```

---

### Step 5: Install an Offline AI 3D Engine into `.rock_vault/`

1. In the **3D-ROCK** web UI (`http://localhost:5173`), click **`AI Engines & Hardware`** in the top-right header (or open the **`Engines`** tab on the left sidebar).
2. Confirm the status shows **`Vault Ready`** / **`Isolated & Connected`** (click **`Scan`** if needed).
3. Review the automatic hardware recommendations and click **`Download & Install to Vault`** on your chosen engine:
   - **RTX 3050 / 3060 (4–8GB VRAM, 12GB RAM):** Start with **`TripoSR (Fast 3D)`** (`~3.8 GB`, `~10–25s`) and optionally **`Hunyuan3D-2mini (mmgp)`** (`~11.5 GB`, `~50–120s`).
   - **High-End GPU (16–24GB VRAM):** Install **`Microsoft TRELLIS (4B PBR)`**, **`Hunyuan3D-2mini`**, or **`TripoSG`**.
   - **Low-End / CPU-Only Laptop:** Install **`TripoSR (Fast 3D)`** (uses CPU Thread-Guard + PyTorch CPU Lite), **or** use Step 6 below for free cloud GPU acceleration.
4. Once installed (**`Active in Vault`**), switch to the **`AI 3D`** tab and start generating via **Text-to-3D (SDXL)** or **Image / 6-View**!

> **Windows 11 Optimization Tip (12GB RAM + RTX 3050):**
> If running **`Hunyuan3D-2mini (mmgp)`** or **`SDXL-Turbo`** on 12GB RAM, increase your Windows SSD Virtual Memory (Pagefile) to prevent out-of-memory crashes during offloading:
> 1. Open **Settings → System → About → Advanced system settings**.
> 2. Under **Performance**, click **Settings → Advanced → Virtual Memory → Change**.
> 3. Uncheck *Automatically manage paging file size*, select your **SSD drive**, choose **Custom size**:
>    - **Initial size (MB):** `16384`
>    - **Maximum size (MB):** `24576`
> 4. Click **Set → OK** and restart Windows.

---

### Step 6: Optional — Free Google Colab T4 GPU Backend (For Low-End Laptops)

If your PC has no NVIDIA GPU and you want `~15–30s` generation for free:
1. Run only the frontend locally (`npm run dev`) and open `http://localhost:5173`.
2. Open [Google Colab](https://colab.research.google.com/) and upload **`3D-ROCK_Free_T4_Colab.ipynb`**.
3. Set **Runtime → Change runtime type → T4 GPU**.
4. Upload **`rock_manager.py`** into the Colab **Files** sidebar (`/content/`).
5. Run **Cell 1** and **Cell 2**, then copy the generated `https://xxxx.trycloudflare.com` URL.
6. Paste that URL into **3D-ROCK → Engines → Local Manager / Free Colab URL** and click **`Connect`**.

---

### Step 7: Optional Production Build

To create an optimized static production build of the Web Studio:
```bash
npm run build
npm run preview
```
The production preview runs at **`http://localhost:4173`**.

---

## Troubleshooting

| Issue / Error | Cause | Solution |
| :--- | :--- | :--- |
| `'python' is not recognized` (Windows) | Python installed without PATH enabled. | Re-run Python 3.10/3.11 installer → **Modify/Repair** → check **"Add Python to environment variables (PATH)"**, then reopen terminal. |
| `npm.ps1 cannot be loaded` (PowerShell) | Windows PowerShell blocks `.ps1` scripts. | Use **Command Prompt (`cmd`)**, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` in PowerShell. |
| `Port 5173` or `Port 8000` already in use | Another local app is using that port. | Close the conflicting app, or run `set ROCK_PORT=8010 && python rock_manager.py` (Windows) / `ROCK_PORT=8010 python3 rock_manager.py` (Unix) and update the URL in the **Engines** tab. |
| `nvidia-smi` not found on NVIDIA PC | Missing or outdated NVIDIA driver. | Install the latest official NVIDIA Studio/Game Ready driver and reboot. |
| Model download interrupted | Slow or unstable internet connection. | Click **`Download & Install to Vault`** again—Hugging Face `snapshot_download(..., resume_download=True)` resumes automatically. |
| Need to reset all downloaded AI models | Corrupted venv or freeing SSD space. | Delete the hidden `.rock_vault/` folder inside `3D-ROCK/` (or click the **Trash** icon next to any engine in the UI). Global Python stays untouched. |

---

## Project Structure

```text
3D-ROCK/
├── src/
│   ├── App.jsx                   # Complete 3D-ROCK v2.0 React + Three.js PBR Studio
│   ├── main.jsx                  # React DOM entry point
│   └── index.css                 # Base styling & Gemini Neon accent theme
├── docs/
│   └── screenshots/              # Walkthrough screenshots for README
├── rock_manager.py               # Zero-dependency Hardware Scanner, Private Vault & AI Worker Manager
├── 3D-ROCK_Free_T4_Colab.ipynb   # Free Google Colab T4 GPU cloud backend notebook
├── start_windows.bat             # Windows one-click launcher
├── start_unix.sh                 # macOS / Linux one-click launcher
├── package.json                  # Frontend dependencies (MIT)
├── vite.config.js                # Vite configuration
├── index.html                    # HTML entry point
├── .gitignore                    # Excludes node_modules/ and .rock_vault/
├── LICENSE                       # MIT License
└── README.md                     # Full documentation & manual install guide
```

---

## License

This project is licensed under the **MIT License** (100% permissive, zero GPL copyleft). See the [`LICENSE`](LICENSE) file for full details.

*(Note: External AI model weights downloaded by users into `.rock_vault/` remain subject to their respective upstream licenses—MIT for TripoSR, TripoSG, and Microsoft TRELLIS; Open Weights/Community licenses for SDXL-Turbo and Hunyuan3D-2mini.)*

---

## Credits & Author

- **Developer & System Architect:** **Rory Prayana (`RORYROCKINLAND`)**
  - **Instagram:** [@roryrockinland](https://instagram.com/roryrockinland)
  - **Email:** [roryjnr181@gmail.com](mailto:roryjnr181@gmail.com)
- **AI Architecture & Engineering:** Powered by **Gemini Neon**
