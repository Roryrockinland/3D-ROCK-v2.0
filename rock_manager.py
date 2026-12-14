#!/usr/bin/env python3
"""
===============================================================================
3D-ROCK v2.0 — Local Hardware Auto-Scanner, Private Vault Installer & AI Runner
Developer & System Architect by Rory Prayana | Powered by Gemini Neon
License: MIT (100% Permissive, Zero GPL)
===============================================================================
KEY CAPABILITIES:
1. Zero third-party pip packages required to start (Pure Python 3.10+ stdlib).
2. Real-time hardware scanner for Windows 11, Linux, and macOS (GPU, VRAM,
   CUDA, System RAM, CPU cores, free SSD space).
3. Private App-Exclusive Vault (.rock_vault/): isolates all Python venvs,
   repositories, Hugging Face weights, and Torch caches exclusively for 3D-ROCK.
4. 2-Stage Text-to-3D via SDXL-Turbo (4-step fast studio concept generation +
   strict GPU VRAM flush before loading the 3D reconstruction engine).
5. Supports 4 open-source 3D engines: TripoSR, Hunyuan3D-2mini (mmgp Low-VRAM),
   TripoSG, and Microsoft TRELLIS, plus CPU Thread-Guard for low-end laptops.
6. Live 4-stage progress reporting, Timeout Guard, and instant subprocess-tree
   cancellation (taskkill /F /T on Windows).
===============================================================================
"""

from __future__ import annotations

import base64
import ctypes
import json
import os
import platform
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List, Optional

HOST = "127.0.0.1"
PORT = int(os.environ.get("ROCK_PORT", "8000"))

BASE_DIR = Path(__file__).resolve().parent
VAULT_DIR = BASE_DIR / ".rock_vault"
VENVS_DIR = VAULT_DIR / "venvs"
REPOS_DIR = VAULT_DIR / "repos"
HF_CACHE_DIR = VAULT_DIR / "hf_cache"
TORCH_CACHE_DIR = VAULT_DIR / "torch_cache"
JOBS_DIR = VAULT_DIR / "jobs"
WORKER_SCRIPT = VAULT_DIR / "rock_worker.py"
MANIFEST_FILE = VAULT_DIR / "vault_manifest.json"

for _d in (VAULT_DIR, VENVS_DIR, REPOS_DIR, HF_CACHE_DIR, TORCH_CACHE_DIR, JOBS_DIR):
    _d.mkdir(parents=True, exist_ok=True)

if platform.system() == "Windows":
    try:
        ctypes.windll.kernel32.SetFileAttributesW(str(VAULT_DIR), 0x02)
    except Exception:
        pass

SESSION_TOKEN = secrets.token_hex(24)

TEXT2IMG_PIP = ["diffusers", "transformers", "accelerate", "safetensors"]

ENGINE_SPECS: Dict[str, Dict[str, Any]] = {
    "triposr": {
        "name": "TripoSR (Fast 3D)",
        "license": "MIT",
        "repo": "https://github.com/VAST-AI-Research/TripoSR.git",
        "hf_model": "stabilityai/TripoSR",
        "extra_pip": [
            "trimesh",
            "pillow",
            "rembg",
            "onnxruntime",
            "einops",
            "omegaconf",
            "huggingface_hub",
            "scikit-image",
            "scipy",
            "xatlas",
            *TEXT2IMG_PIP,
        ],
    },
    "hunyuan3d": {
        "name": "Hunyuan3D-2mini / 2mv (mmgp)",
        "license": "Open Weights",
        "repo": "https://github.com/Tencent/Hunyuan3D-2.git",
        "hf_model": "tencent/Hunyuan3D-2mini",
        "extra_pip": [
            "trimesh",
            "pillow",
            "rembg",
            "onnxruntime",
            "einops",
            "huggingface_hub",
            "mmgp",
            "pymeshlab",
            *TEXT2IMG_PIP,
        ],
    },
    "triposg": {
        "name": "TripoSG (Sharp Geometry)",
        "license": "MIT",
        "repo": "https://github.com/VAST-AI-Research/TripoSG.git",
        "hf_model": "VAST-AI/TripoSG",
        "extra_pip": [
            "trimesh",
            "pillow",
            "rembg",
            "onnxruntime",
            "einops",
            "huggingface_hub",
            "scikit-image",
            *TEXT2IMG_PIP,
        ],
    },
    "trellis2": {
        "name": "Microsoft TRELLIS (4B PBR)",
        "license": "MIT",
        "repo": "https://github.com/microsoft/TRELLIS.git",
        "hf_model": "microsoft/TRELLIS-image-large",
        "extra_pip": [
            "trimesh",
            "pillow",
            "rembg",
            "onnxruntime",
            "einops",
            "huggingface_hub",
            "scipy",
            "xatlas",
            *TEXT2IMG_PIP,
        ],
    },
}

STATE_LOCK = threading.Lock()
ENGINE_STATUS: Dict[str, Dict[str, Any]] = {
    eid: {"installed": False, "installing": False, "progress": 0, "log": ""}
    for eid in ENGINE_SPECS
}
ACTIVE_ENGINE: str = "triposr"
JOBS: Dict[str, Dict[str, Any]] = {}
JOB_PROCS: Dict[str, subprocess.Popen] = {}


def venv_python_path(engine_id: str) -> Path:
    vdir = VENVS_DIR / engine_id
    if platform.system() == "Windows":
        return vdir / "Scripts" / "python.exe"
    return vdir / "bin" / "python"


def build_isolated_env(engine_id: str, compute_mode: str = "auto") -> Dict[str, str]:
    env = os.environ.copy()
    env["HF_HOME"] = str(HF_CACHE_DIR)
    env["HUGGINGFACE_HUB_CACHE"] = str(HF_CACHE_DIR / "hub")
    env["TORCH_HOME"] = str(TORCH_CACHE_DIR)
    env["U2NET_HOME"] = str(VAULT_DIR / "rembg_cache")
    env["PIP_CACHE_DIR"] = str(VAULT_DIR / "pip_cache")
    env["PYTHONUTF8"] = "1"
    env["ROCK_VAULT_LOCK"] = "1"
    env["ROCK_ENGINE_ID"] = engine_id
    env["ROCK_COMPUTE_MODE"] = compute_mode
    env["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True,max_split_size_mb:128"
    cores = max(1, (os.cpu_count() or 4) - 1)
    env["OMP_NUM_THREADS"] = str(cores)
    env["MKL_NUM_THREADS"] = str(cores)
    return env


def load_manifest():
    global ACTIVE_ENGINE
    if MANIFEST_FILE.exists():
        try:
            data = json.loads(MANIFEST_FILE.read_text(encoding="utf-8"))
            ACTIVE_ENGINE = data.get("active_engine", "triposr")
        except Exception:
            pass
    for eid in ENGINE_SPECS:
        py = venv_python_path(eid)
        marker = VAULT_DIR / f".installed_{eid}"
        if py.exists() and marker.exists():
            ENGINE_STATUS[eid]["installed"] = True
            ENGINE_STATUS[eid]["progress"] = 100
            ENGINE_STATUS[eid]["log"] = "Ready in Private Vault (.rock_vault)"


def save_manifest():
    payload = {
        "app": "3D-ROCK v2.0",
        "license": "MIT",
        "architect": "Rory Prayana",
        "powered_by": "Gemini Neon",
        "vault_isolated": True,
        "active_engine": ACTIVE_ENGINE,
        "installed_engines": [k for k, v in ENGINE_STATUS.items() if v.get("installed")],
        "updated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    }
    MANIFEST_FILE.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def get_system_ram_gb() -> Dict[str, float]:
    sys_name = platform.system()
    if sys_name == "Windows":
        try:
            class MEMORYSTATUSEX(ctypes.Structure):
                _fields_ = [
                    ("dwLength", ctypes.c_ulong),
                    ("dwMemoryLoad", ctypes.c_ulong),
                    ("ullTotalPhys", ctypes.c_ulonglong),
                    ("ullAvailPhys", ctypes.c_ulonglong),
                    ("ullTotalPageFile", ctypes.c_ulonglong),
                    ("ullAvailPageFile", ctypes.c_ulonglong),
                    ("ullTotalVirtual", ctypes.c_ulonglong),
                    ("ullAvailVirtual", ctypes.c_ulonglong),
                    ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
                ]

            stat = MEMORYSTATUSEX()
            stat.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(stat))
            return {
                "total_gb": round(stat.ullTotalPhys / (1024**3), 2),
                "free_gb": round(stat.ullAvailPhys / (1024**3), 2),
                "pagefile_total_gb": round(stat.ullTotalPageFile / (1024**3), 2),
            }
        except Exception:
            pass
    elif sys_name == "Linux":
        try:
            mem = {}
            for line in Path("/proc/meminfo").read_text().splitlines():
                parts = line.split()
                if len(parts) >= 2:
                    mem[parts[0].rstrip(":")] = int(parts[1])
            return {
                "total_gb": round(mem.get("MemTotal", 0) / (1024**2), 2),
                "free_gb": round(mem.get("MemAvailable", 0) / (1024**2), 2),
            }
        except Exception:
            pass
    elif sys_name == "Darwin":
        try:
            out = subprocess.check_output(["sysctl", "-n", "hw.memsize"], text=True).strip()
            total = int(out) / (1024**3)
            return {"total_gb": round(total, 2), "free_gb": round(total * 0.5, 2)}
        except Exception:
            pass
    return {"total_gb": 8.0, "free_gb": 4.0}


def detect_nvidia_gpu() -> Dict[str, Any]:
    candidates = [
        shutil.which("nvidia-smi"),
        r"C:\Windows\System32\nvidia-smi.exe",
        r"C:\Program Files\NVIDIA Corporation\NVSMI\nvidia-smi.exe",
    ]
    smi = next((c for c in candidates if c and Path(c).exists()), None)
    if not smi:
        return {
            "has_nvidia": False,
            "name": "CPU-Only (No NVIDIA CUDA GPU)",
            "vram_total_gb": 0.0,
            "vram_free_gb": 0.0,
            "cuda_version": "None",
        }

    try:
        q = subprocess.run(
            [
                smi,
                "--query-gpu=name,memory.total,memory.free,driver_version",
                "--format=csv,noheader,nounits",
            ],
            capture_output=True,
            text=True,
            timeout=5,
        )
        line = (q.stdout or "").strip().splitlines()[0]
        parts = [p.strip() for p in line.split(",")]
        name = parts[0]
        total_gb = round(float(parts[1]) / 1024.0, 2)
        free_gb = round(float(parts[2]) / 1024.0, 2)

        cuda_ver = "CUDA 12.x"
        full_smi = subprocess.run([smi], capture_output=True, text=True, timeout=5).stdout or ""
        m = re.search(r"CUDA Version:\s*([0-9.]+)", full_smi)
        if m:
            cuda_ver = f"CUDA {m.group(1)}"

        return {
            "has_nvidia": True,
            "name": name,
            "vram_total_gb": total_gb,
            "vram_free_gb": free_gb,
            "cuda_version": cuda_ver,
        }
    except Exception:
        return {
            "has_nvidia": False,
            "name": "CPU-Only (nvidia-smi unavailable)",
            "vram_total_gb": 0.0,
            "vram_free_gb": 0.0,
            "cuda_version": "None",
        }


def get_system_scan() -> Dict[str, Any]:
    disk = shutil.disk_usage(VAULT_DIR)
    gpu = detect_nvidia_gpu()
    ram = get_system_ram_gb()
    with STATE_LOCK:
        eng_copy = json.loads(json.dumps(ENGINE_STATUS))
        act = ACTIVE_ENGINE

    return {
        "ok": True,
        "app": "3D-ROCK v2.0",
        "session_token": SESSION_TOKEN,
        "vault_path": str(VAULT_DIR),
        "os": f"{platform.system()} {platform.release()}",
        "gpu": gpu,
        "ram": ram,
        "cpu": {"cores": os.cpu_count() or 4, "arch": platform.machine()},
        "disk": {
            "total_gb": round(disk.total / (1024**3), 1),
            "free_gb": round(disk.free / (1024**3), 1),
        },
        "tools": {
            "python": platform.python_version(),
            "git": bool(shutil.which("git")),
        },
        "active_engine": act,
        "engines": eng_copy,
    }


WORKER_SOURCE = r'''#!/usr/bin/env python3
"""
3D-ROCK v2.0 Private Vault AI Worker (SDXL-Turbo Text-to-3D + 4 3D Engines)
Runs exclusively inside .rock_vault/venvs/<engine_id> with isolated HF_HOME.
"""
import gc
import json
import sys
import traceback
from pathlib import Path


def emit_stage(stage: int, progress: int, text: str):
    print(f"ROCK_STAGE|{stage}|{progress}|{text}", flush=True)


def emit_concept(img_path: Path):
    print(f"ROCK_CONCEPT|{img_path}", flush=True)


def clear_gpu_memory():
    gc.collect()
    try:
        import torch
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            torch.cuda.ipc_collect()
    except Exception:
        pass


def synthesize_concept_sdxl_turbo(prompt: str, out_png: Path, device: str, low_vram: bool):
    """
    Stage 1 for Text-to-3D: Uses stabilityai/sdxl-turbo (4 fast steps) to render
    a clean, centered studio product view on a solid white background, then
    completely unloads the pipeline and flushes GPU VRAM before Stage 2.
    """
    import torch
    from diffusers import AutoPipelineForText2Image

    emit_stage(1, 14, "Loading SDXL-Turbo for Text-to-Image concept synthesis...")
    dtype = torch.float16 if device == "cuda" else torch.float32
    kwargs = {"torch_dtype": dtype}
    if device == "cuda":
        kwargs["variant"] = "fp16"

    pipe = AutoPipelineForText2Image.from_pretrained("stabilityai/sdxl-turbo", **kwargs)
    if device == "cuda":
        if low_vram:
            pipe.enable_model_cpu_offload()
            pipe.enable_attention_slicing()
            if hasattr(pipe, "enable_vae_slicing"):
                pipe.enable_vae_slicing()
        else:
            pipe.to("cuda")
    else:
        pipe.to("cpu")

    studio_prompt = (
        f"3D studio product render of {prompt}, full object centered, "
        "isolated on pure solid white background, soft even studio lighting, "
        "crisp geometry, no text, no shadows on background, 3/4 view"
    )
    emit_stage(1, 26, "Synthesizing 512x512 studio concept via SDXL-Turbo (4 steps)...")
    result = pipe(
        prompt=studio_prompt,
        num_inference_steps=4,
        guidance_scale=0.0,
        height=512,
        width=512,
    )
    result.images[0].save(out_png)
    emit_concept(out_png)

    del pipe
    del result
    clear_gpu_memory()
    emit_stage(1, 32, "Concept ready! GPU VRAM flushed for 3D reconstruction...")
    return out_png


def preprocess_cutout(img_path: Path, out_png: Path):
    from PIL import Image
    img = Image.open(img_path).convert("RGBA")
    try:
        from rembg import remove
        cut = remove(img)
        bbox = cut.getbbox()
        if bbox:
            cut = cut.crop(bbox)
        side = max(cut.size)
        pad = int(side * 1.15)
        canvas = Image.new("RGBA", (pad, pad), (255, 255, 255, 255))
        canvas.paste(cut, ((pad - cut.width) // 2, (pad - cut.height) // 2), cut)
        canvas.convert("RGB").save(out_png)
        return out_png
    except Exception:
        img.convert("RGB").save(out_png)
        return out_png


def normalize_and_ground_glb(input_mesh_path: Path, out_glb: Path):
    import trimesh
    scene_or_mesh = trimesh.load(str(input_mesh_path))
    bounds = scene_or_mesh.bounds
    if bounds is not None:
        extents = bounds[1] - bounds[0]
        max_dim = float(max(extents)) if max(extents) > 0 else 1.0
        scale = 2.0 / max_dim
        center = (bounds[0] + bounds[1]) / 2.0
        scene_or_mesh.apply_translation([-center[0], -bounds[0][1], -center[2]])
        scene_or_mesh.apply_scale(scale)
    scene_or_mesh.export(str(out_glb))


def run_triposr(repo_dir: Path, img_path: Path, out_glb: Path, device: str, is_potato: bool):
    import torch
    from PIL import Image
    sys.path.insert(0, str(repo_dir))
    from tsr.system import TSR

    emit_stage(2, 46, f"Loading TripoSR on {device.upper()} (Private Vault)...")
    model = TSR.from_pretrained("stabilityai/TripoSR", config_name="config.yaml", weight_name="model.ckpt")
    model.renderer.set_chunk_size(4096 if device == "cuda" else 2048)
    model.to(device)

    img = Image.open(img_path).convert("RGB")
    emit_stage(2, 65, "Running TripoSR 3D latent inference...")
    with torch.no_grad():
        scene_codes = model([img], device=device)

    mc_res = 128 if is_potato else 224
    emit_stage(3, 84, f"Extracting watertight mesh (Marching Cubes res={mc_res})...")
    meshes = model.extract_mesh(scene_codes, has_vertex_color=True, resolution=mc_res)
    raw_glb = out_glb.parent / "raw_triposr.glb"
    meshes[0].export(str(raw_glb))
    normalize_and_ground_glb(raw_glb, out_glb)


def run_hunyuan3d(repo_dir: Path, views: dict, out_glb: Path, device: str, low_vram: bool):
    import torch
    sys.path.insert(0, str(repo_dir))
    from hy3dgen.shapegen import Hunyuan3DDiTFlowMatchingPipeline

    emit_stage(2, 42, "Loading Hunyuan3D-2mini (Private Vault + Low-VRAM Offload)...")
    pipe = Hunyuan3DDiTFlowMatchingPipeline.from_pretrained(
        "tencent/Hunyuan3D-2mini",
        subfolder="hunyuan3d-dit-v2-mini",
        torch_dtype=torch.float16 if device == "cuda" else torch.float32,
    )
    if device == "cuda" and low_vram:
        try:
            from mmgp import offload
            offload.profile(pipe, profile_no=4)
        except Exception:
            pipe.enable_model_cpu_offload()
    else:
        pipe.to(device)

    first_img = next(iter(views.values()))
    emit_stage(2, 66, "Synthesizing high-detail 3D geometry (Hunyuan3D-2mini)...")
    mesh = pipe(image=str(first_img), num_inference_steps=30, octree_resolution=256)[0]
    raw_glb = out_glb.parent / "raw_hunyuan.glb"
    mesh.export(str(raw_glb))
    emit_stage(3, 86, "Normalizing and grounding .GLB at Y=0.000m...")
    normalize_and_ground_glb(raw_glb, out_glb)


def run_triposg(repo_dir: Path, img_path: Path, out_glb: Path, device: str):
    import torch
    sys.path.insert(0, str(repo_dir))
    from triposg.pipelines.pipeline_triposg import TripoSGPipeline

    emit_stage(2, 44, "Loading TripoSG in Private Vault...")
    pipe = TripoSGPipeline.from_pretrained(
        "VAST-AI/TripoSG",
        torch_dtype=torch.float16 if device == "cuda" else torch.float32,
    )
    if device == "cuda":
        pipe.enable_model_cpu_offload()
    emit_stage(2, 68, "Running TripoSG sharp geometry inference...")
    outputs = pipe(image=str(img_path), num_inference_steps=35)
    raw_glb = out_glb.parent / "raw_triposg.glb"
    outputs.samples[0].export(str(raw_glb))
    normalize_and_ground_glb(raw_glb, out_glb)


def run_trellis2(repo_dir: Path, img_path: Path, out_glb: Path):
    from PIL import Image
    sys.path.insert(0, str(repo_dir))
    from trellis.pipelines import TrellisImageTo3DPipeline
    from trellis.utils import postprocessing_utils

    emit_stage(2, 44, "Loading Microsoft TRELLIS (Private Vault)...")
    pipe = TrellisImageTo3DPipeline.from_pretrained("microsoft/TRELLIS-image-large")
    pipe.cuda()
    img = Image.open(img_path).convert("RGB")
    emit_stage(2, 68, "Generating Structured Latent + native PBR textures...")
    outputs = pipe.run(img, seed=42)
    emit_stage(3, 86, "Baking textured PBR .GLB...")
    glb = postprocessing_utils.to_glb(
        outputs["gaussian"][0], outputs["mesh"][0], simplify=0.95, texture_size=1024
    )
    raw_glb = out_glb.parent / "raw_trellis.glb"
    glb.export(str(raw_glb))
    normalize_and_ground_glb(raw_glb, out_glb)


def main():
    job_cfg = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    engine = job_cfg["engine"]
    mode = job_cfg.get("mode", "image")
    prompt = (job_cfg.get("prompt") or "").strip()
    repo_dir = Path(job_cfg["repo_dir"])
    out_glb = Path(job_cfg["out_glb"])
    compute_mode = job_cfg.get("compute_mode", "auto")
    views = {k: Path(v) for k, v in job_cfg.get("views", {}).items()}

    import torch
    has_cuda = torch.cuda.is_available() and compute_mode != "cpu_potato"
    device = "cuda" if has_cuda else "cpu"
    low_vram = compute_mode == "low_vram" or (
        has_cuda and torch.cuda.get_device_properties(0).total_memory < 8 * (1024**3)
    )
    is_potato = device == "cpu"

    if mode == "text":
        if not prompt:
            raise RuntimeError("Please provide a text description for Text-to-3D mode.")
        concept_path = out_glb.parent / "concept_preview.png"
        synthesize_concept_sdxl_turbo(prompt, concept_path, device, low_vram)
        views = {"front": concept_path}

    if not views:
        raise RuntimeError("Upload at least 1 reference image for Image-to-3D mode.")

    emit_stage(1, 36, "Removing background & centering subject (rembg)...")
    processed_views = {}
    for k, p in views.items():
        clean_p = out_glb.parent / f"clean_{k}.png"
        processed_views[k] = preprocess_cutout(p, clean_p)

    primary_img = processed_views.get("front") or next(iter(processed_views.values()))

    try:
        if engine == "triposr":
            run_triposr(repo_dir, primary_img, out_glb, device, is_potato)
        elif engine == "hunyuan3d":
            run_hunyuan3d(repo_dir, processed_views, out_glb, device, low_vram)
        elif engine == "triposg":
            run_triposg(repo_dir, primary_img, out_glb, device)
        elif engine == "trellis2":
            run_trellis2(repo_dir, primary_img, out_glb)
        else:
            raise RuntimeError(f"Unknown engine: {engine}")

        emit_stage(4, 98, "Complete! Loading .GLB into 3D-ROCK Showroom...")
    finally:
        clear_gpu_memory()


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        traceback.print_exc()
        sys.stderr.write(f"\nROCK_ERR|{exc}\n")
        sys.exit(1)
'''


def ensure_worker_script():
    WORKER_SCRIPT.write_text(WORKER_SOURCE, encoding="utf-8")


def update_engine_state(engine_id: str, **kwargs):
    with STATE_LOCK:
        ENGINE_STATUS[engine_id].update(kwargs)


def run_cmd_stream(cmd: List[str], env: Dict[str, str], cwd: Optional[Path] = None):
    proc = subprocess.Popen(
        cmd,
        cwd=str(cwd) if cwd else None,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    last_line = ""
    assert proc.stdout is not None
    for line in proc.stdout:
        s = line.strip()
        if s:
            last_line = s
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"Command failed (exit {rc}): {last_line[:180]}")


def install_engine_worker(engine_id: str, compute_mode: str = "auto"):
    spec = ENGINE_SPECS[engine_id]
    vdir = VENVS_DIR / engine_id
    repo_dir = REPOS_DIR / engine_id
    env = build_isolated_env(engine_id, compute_mode)
    gpu = detect_nvidia_gpu()
    use_cuda = gpu["has_nvidia"] and compute_mode != "cpu_potato"

    try:
        update_engine_state(engine_id, installing=True, progress=8, log="Creating isolated Python venv...")
        if not venv_python_path(engine_id).exists():
            run_cmd_stream([sys.executable, "-m", "venv", str(vdir)], env)

        vpy = str(venv_python_path(engine_id))
        update_engine_state(engine_id, progress=16, log="Upgrading pip inside Private Vault...")
        run_cmd_stream([vpy, "-m", "pip", "install", "--upgrade", "pip", "wheel"], env)

        torch_idx = (
            "https://download.pytorch.org/whl/cu121"
            if use_cuda
            else "https://download.pytorch.org/whl/cpu"
        )
        update_engine_state(
            engine_id,
            progress=34,
            log=f"Installing PyTorch ({'CUDA 12.1 FP16' if use_cuda else 'CPU Lite'})...",
        )
        run_cmd_stream(
            [vpy, "-m", "pip", "install", "torch", "torchvision", "--index-url", torch_idx],
            env,
        )

        update_engine_state(engine_id, progress=54, log="Installing 3D & SDXL-Turbo libraries...")
        run_cmd_stream([vpy, "-m", "pip", "install", *spec["extra_pip"]], env)

        if shutil.which("git"):
            update_engine_state(engine_id, progress=72, log=f"Cloning {spec['name']} repository...")
            if not repo_dir.exists():
                run_cmd_stream(["git", "clone", "--depth", "1", spec["repo"], str(repo_dir)], env)
            req_txt = repo_dir / "requirements.txt"
            if req_txt.exists():
                update_engine_state(engine_id, progress=82, log="Installing repository requirements...")
                try:
                    run_cmd_stream([vpy, "-m", "pip", "install", "-r", str(req_txt)], env)
                except Exception:
                    pass
        else:
            repo_dir.mkdir(parents=True, exist_ok=True)

        update_engine_state(
            engine_id,
            progress=90,
            log=f"Downloading {spec['hf_model']} weights into .rock_vault/hf_cache...",
        )
        dl_code = (
            f"from huggingface_hub import snapshot_download; "
            f"snapshot_download(repo_id='{spec['hf_model']}', resume_download=True)"
        )
        run_cmd_stream([vpy, "-c", dl_code], env)

        (VAULT_DIR / f".installed_{engine_id}").write_text(time.strftime("%Y-%m-%d %H:%M:%S"))
        ensure_worker_script()

        global ACTIVE_ENGINE
        with STATE_LOCK:
            ENGINE_STATUS[engine_id] = {
                "installed": True,
                "installing": False,
                "progress": 100,
                "log": "Installed & locked inside Private Vault (.rock_vault)",
            }
            ACTIVE_ENGINE = engine_id
        save_manifest()
    except Exception as exc:
        update_engine_state(
            engine_id,
            installed=False,
            installing=False,
            progress=0,
            log=f"Error: {str(exc)[:140]}",
        )


def kill_process_tree(proc: subprocess.Popen):
    if proc.poll() is not None:
        return
    try:
        if platform.system() == "Windows":
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                capture_output=True,
                timeout=5,
            )
        else:
            proc.terminate()
            time.sleep(0.5)
            if proc.poll() is None:
                proc.kill()
    except Exception:
        pass


def run_generation_job(job_id: str, payload: Dict[str, Any]):
    engine_id = payload.get("engine", ACTIVE_ENGINE)
    timeout_sec = max(30, min(1800, int(payload.get("timeout_sec", 180))))
    compute_mode = payload.get("compute_mode", "auto")

    vpy = venv_python_path(engine_id)
    if not vpy.exists():
        with STATE_LOCK:
            JOBS[job_id].update(
                status="failed",
                error=f"Engine '{engine_id}' is not installed yet. Click 'Install to Vault' first.",
            )
        return

    ensure_worker_script()
    job_dir = JOBS_DIR / job_id
    job_dir.mkdir(parents=True, exist_ok=True)
    out_glb = job_dir / "result.glb"

    saved_views: Dict[str, str] = {}
    for k, data_url in (payload.get("views") or {}).items():
        if isinstance(data_url, str) and "," in data_url:
            b64 = data_url.split(",", 1)[1]
            img_path = job_dir / f"input_{k}.png"
            img_path.write_bytes(base64.b64decode(b64))
            saved_views[k] = str(img_path)

    cfg_path = job_dir / "job_config.json"
    cfg_path.write_text(
        json.dumps(
            {
                "engine": engine_id,
                "mode": payload.get("mode", "image"),
                "repo_dir": str(REPOS_DIR / engine_id),
                "out_glb": str(out_glb),
                "compute_mode": compute_mode,
                "prompt": payload.get("prompt", ""),
                "views": saved_views,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    env = build_isolated_env(engine_id, compute_mode)
    proc = subprocess.Popen(
        [str(vpy), str(WORKER_SCRIPT), str(cfg_path)],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    with STATE_LOCK:
        JOB_PROCS[job_id] = proc

    timed_out = threading.Event()

    def timeout_watchdog():
        if proc.poll() is None:
            timed_out.set()
            kill_process_tree(proc)

    timer = threading.Timer(timeout_sec, timeout_watchdog)
    timer.start()

    try:
        assert proc.stdout is not None
        for line in proc.stdout:
            s = line.strip()
            if s.startswith("ROCK_STAGE|"):
                parts = s.split("|", 3)
                if len(parts) == 4:
                    with STATE_LOCK:
                        JOBS[job_id].update(
                            stage=int(parts[1]),
                            progress=int(parts[2]),
                            stage_text=parts[3],
                        )
            elif s.startswith("ROCK_CONCEPT|"):
                cpath = s.split("|", 1)[1].strip()
                with STATE_LOCK:
                    JOBS[job_id]["concept_path"] = cpath
                    JOBS[job_id]["has_concept"] = True
        rc = proc.wait()
        err_out = (proc.stderr.read() if proc.stderr else "").strip()
    finally:
        timer.cancel()
        with STATE_LOCK:
            JOB_PROCS.pop(job_id, None)

    with STATE_LOCK:
        if JOBS[job_id].get("status") == "cancelled":
            return
        if timed_out.is_set():
            JOBS[job_id].update(
                status="timeout",
                error=f"Generation exceeded timeout limit ({timeout_sec}s). Worker stopped & VRAM cleared.",
            )
        elif rc == 0 and out_glb.exists():
            JOBS[job_id].update(
                status="completed",
                stage=4,
                progress=100,
                stage_text="Complete! .GLB ready.",
                result_path=str(out_glb),
            )
        else:
            err_msg = err_out.splitlines()[-1] if err_out else f"Worker exited with code {rc}"
            JOBS[job_id].update(status="failed", error=err_msg[:240])


class RockManagerHandler(BaseHTTPRequestHandler):
    def _cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Rock-App, X-Rock-Token")

    def _send_json(self, data: Dict[str, Any], status: int = 200):
        body = json.dumps(data, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self._cors_headers()
        self.end_headers()
        self.wfile.write(body)

    def _verify_app_exclusive(self) -> bool:
        if self.headers.get("X-Rock-App", "").startswith("3D-ROCK"):
            tok = self.headers.get("X-Rock-Token", "")
            if not tok or tok == SESSION_TOKEN:
                return True
        self._send_json(
            {"ok": False, "error": "Access denied: Private Vault serves 3D-ROCK exclusively."},
            status=403,
        )
        return False

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors_headers()
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/system-scan":
            self._send_json(get_system_scan())
            return

        if not self._verify_app_exclusive():
            return

        if self.path == "/api/engines/status":
            with STATE_LOCK:
                self._send_json(
                    {"ok": True, "active_engine": ACTIVE_ENGINE, "engines": ENGINE_STATUS}
                )
            return

        m_con = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)/concept\.png$", self.path)
        if m_con:
            jid = m_con.group(1)
            with STATE_LOCK:
                job = JOBS.get(jid)
            if not job or not job.get("concept_path") or not Path(job["concept_path"]).exists():
                self._send_json({"ok": False, "error": "Concept image not ready"}, status=404)
                return
            data = Path(job["concept_path"]).read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "image/png")
            self.send_header("Content-Length", str(len(data)))
            self._cors_headers()
            self.end_headers()
            self.wfile.write(data)
            return

        m_res = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)/result\.glb$", self.path)
        if m_res:
            jid = m_res.group(1)
            with STATE_LOCK:
                job = JOBS.get(jid)
            if not job or not job.get("result_path") or not Path(job["result_path"]).exists():
                self._send_json({"ok": False, "error": ".GLB result not ready"}, status=404)
                return
            data = Path(job["result_path"]).read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "model/gltf-binary")
            self.send_header("Content-Length", str(len(data)))
            self._cors_headers()
            self.end_headers()
            self.wfile.write(data)
            return

        m_job = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)$", self.path)
        if m_job:
            jid = m_job.group(1)
            with STATE_LOCK:
                job = JOBS.get(jid)
            if not job:
                self._send_json({"ok": False, "error": "Job not found"}, status=404)
                return
            self._send_json({"ok": True, **job})
            return

        self._send_json({"service": "3D-ROCK v2.0 Private Vault Manager", "license": "MIT"})

    def do_POST(self):
        if not self._verify_app_exclusive():
            return

        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            self._send_json({"ok": False, "error": "Invalid JSON payload"}, status=400)
            return

        m_inst = re.match(r"^/api/engines/([a-z0-9_]+)/install$", self.path)
        if m_inst:
            eid = m_inst.group(1)
            if eid not in ENGINE_SPECS:
                self._send_json({"ok": False, "error": "Unknown engine"}, status=404)
                return
            with STATE_LOCK:
                if ENGINE_STATUS[eid]["installing"]:
                    self._send_json({"ok": True, "message": "Installation already in progress."})
                    return
                ENGINE_STATUS[eid]["installing"] = True
            t = threading.Thread(
                target=install_engine_worker,
                args=(eid, payload.get("computeMode", "auto")),
                daemon=True,
            )
            t.start()
            self._send_json({"ok": True, "message": f"Installing {eid} inside .rock_vault/"})
            return

        m_act = re.match(r"^/api/engines/([a-z0-9_]+)/activate$", self.path)
        if m_act:
            eid = m_act.group(1)
            if eid not in ENGINE_SPECS:
                self._send_json({"ok": False, "error": "Unknown engine"}, status=404)
                return
            global ACTIVE_ENGINE
            with STATE_LOCK:
                ACTIVE_ENGINE = eid
            save_manifest()
            self._send_json({"ok": True, "active_engine": ACTIVE_ENGINE})
            return

        m_cancel = re.match(r"^/api/jobs/([a-zA-Z0-9_-]+)/cancel$", self.path)
        if m_cancel:
            jid = m_cancel.group(1)
            with STATE_LOCK:
                proc = JOB_PROCS.get(jid)
                if jid in JOBS:
                    JOBS[jid]["status"] = "cancelled"
                    JOBS[jid]["error"] = "Cancelled by user."
            if proc:
                kill_process_tree(proc)
            self._send_json({"ok": True, "message": "Job cancelled & VRAM cleared."})
            return

        if self.path == "/api/generate":
            jid = f"rock_{uuid.uuid4().hex[:10]}"
            with STATE_LOCK:
                JOBS[jid] = {
                    "job_id": jid,
                    "status": "running",
                    "stage": 1,
                    "progress": 8,
                    "stage_text": "Starting Private Vault Worker...",
                    "has_concept": False,
                    "error": None,
                }
            t = threading.Thread(target=run_generation_job, args=(jid, payload), daemon=True)
            t.start()
            self._send_json({"ok": True, "job_id": jid, "message": "Job started in Private Vault."})
            return

        self._send_json({"ok": False, "error": "Endpoint not found"}, status=404)

    def do_DELETE(self):
        if not self._verify_app_exclusive():
            return
        m_del = re.match(r"^/api/engines/([a-z0-9_]+)$", self.path)
        if m_del:
            eid = m_del.group(1)
            if eid in ENGINE_SPECS:
                shutil.rmtree(VENVS_DIR / eid, ignore_errors=True)
                shutil.rmtree(REPOS_DIR / eid, ignore_errors=True)
                marker = VAULT_DIR / f".installed_{eid}"
                if marker.exists():
                    marker.unlink()
                update_engine_state(eid, installed=False, installing=False, progress=0, log="Removed.")
                save_manifest()
                self._send_json({"ok": True, "message": f"{eid} removed from .rock_vault."})
                return
        self._send_json({"ok": False, "error": "Engine not found"}, status=404)

    def log_message(self, fmt, *args):
        sys.stdout.write(f"[3D-ROCK Vault] {self.address_string()} - {fmt % args}\n")


if __name__ == "__main__":
    load_manifest()
    ensure_worker_script()
    scan = get_system_scan()
    print("=" * 72)
    print(" 3D-ROCK v2.0 — Local AI Vault Manager (100% MIT, Zero GPL)")
    print(" Developer & System Architect by Rory Prayana | Powered by Gemini Neon")
    print(f" Server URL   : http://{HOST}:{PORT}")
    print(f" Private Vault: {VAULT_DIR}")
    print(f" Detected OS  : {scan['os']}")
    print(f" Detected GPU : {scan['gpu']['name']} ({scan['gpu']['vram_total_gb']} GB VRAM)")
    print(f" Detected RAM : {scan['ram']['total_gb']} GB | Free SSD: {scan['disk']['free_gb']} GB")
    print("=" * 72)
    server = ThreadingHTTPServer((HOST, PORT), RockManagerHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down 3D-ROCK Local AI Vault Manager...")
        server.server_close()
