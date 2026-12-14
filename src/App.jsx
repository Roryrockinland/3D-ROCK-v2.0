import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  Activity,
  AlertTriangle,
  Box,
  Camera,
  CheckCircle2,
  Clock,
  Cloud,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileUp,
  Grid3x3,
  HardDrive,
  Info,
  Layers,
  Lock,
  Mail,
  Maximize2,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Terminal,
  Trash2,
  Upload,
  X,
  Zap
} from 'lucide-react';

// ============================================================================
// 1. 3D-ROCK v2.0 CONSTANTS (100% ENGLISH • MIT LICENSE)
// ============================================================================

const AI_ENGINE_CATALOG = [
  {
    id: 'triposr',
    name: 'TripoSR (Fast 3D)',
    vendor: 'Stability AI & Tripo',
    license: 'MIT',
    diskGb: 3.8,
    pbrLevel: 'Vertex Color + Smooth Watertight Mesh',
    etaGpuSec: [9, 22],
    etaCpuSec: [180, 420]
  },
  {
    id: 'hunyuan3d',
    name: 'Hunyuan3D-2mini (mmgp)',
    vendor: 'Tencent Open-Source',
    license: 'Open Weights',
    diskGb: 11.5,
    pbrLevel: 'High-Detail Shape + Multi-View & Low-VRAM',
    etaGpuSec: [45, 115],
    etaCpuSec: [900, 1800]
  },
  {
    id: 'triposg',
    name: 'TripoSG (Sharp Geometry)',
    vendor: 'VAST / Tripo Team',
    license: 'MIT',
    diskGb: 9.2,
    pbrLevel: 'Ultra-Crisp High-Poly Geometry',
    etaGpuSec: [28, 70],
    etaCpuSec: [900, 1800]
  },
  {
    id: 'trellis2',
    name: 'Microsoft TRELLIS (4B PBR)',
    vendor: 'Microsoft Research',
    license: 'MIT',
    diskGb: 18.5,
    pbrLevel: 'Native PBR + Glass Transmission 4K',
    etaGpuSec: [20, 45],
    etaCpuSec: [1800, 3600]
  }
];

const TIMEOUT_OPTIONS = [
  { value: 60, label: '60s (Fast)' },
  { value: 180, label: '3 min (RTX 3050)' },
  { value: 300, label: '5 min (Offload)' },
  { value: 600, label: '10 min (CPU Mode)' },
  { value: 900, label: '15 min (Max)' }
];

const STUDIO_HDRI_PRESETS = [
  {
    id: 'softbox',
    name: 'Rock Softbox',
    bg: '#0b0f19',
    floor: '#111827',
    ambient: 0.42,
    keyColor: '#ffffff',
    keyIntensity: 2.25,
    panels: [
      { pos: [0, 8, 0], rot: [Math.PI / 2, 0, 0], size: [12, 5], color: '#ffffff', power: 5.5 },
      { pos: [9, 3.5, 4], rot: [0, -Math.PI / 2.2, 0], size: [7, 3.5], color: '#e0f2fe', power: 3.8 },
      { pos: [-9, 3.5, -4], rot: [0, Math.PI / 2.2, 0], size: [7, 3.5], color: '#fef3c7', power: 3.2 },
      { pos: [0, 3, -9], rot: [0, 0, 0], size: [10, 2.5], color: '#cbd5e1', power: 2.5 }
    ]
  },
  {
    id: 'cyber',
    name: 'Gemini Neon Stage',
    bg: '#060813',
    floor: '#090d1a',
    ambient: 0.3,
    keyColor: '#e0f2fe',
    keyIntensity: 1.95,
    panels: [
      { pos: [0, 8, 0], rot: [Math.PI / 2, 0, 0], size: [14, 2.2], color: '#38bdf8', power: 6.0 },
      { pos: [9, 3, 2], rot: [0, -Math.PI / 2, 0], size: [8, 2.5], color: '#e879f9', power: 5.2 },
      { pos: [-9, 3, -2], rot: [0, Math.PI / 2, 0], size: [8, 2.5], color: '#60a5fa', power: 5.2 },
      { pos: [0, 2.5, 9], rot: [0, Math.PI, 0], size: [10, 2], color: '#ffffff', power: 3.0 }
    ]
  },
  {
    id: 'sunset',
    name: 'Golden Sunset',
    bg: '#160f14',
    floor: '#171219',
    ambient: 0.45,
    keyColor: '#fed7aa',
    keyIntensity: 2.5,
    panels: [
      { pos: [8, 4.5, 6], rot: [0, -Math.PI / 2.5, 0], size: [9, 4], color: '#fb923c', power: 5.8 },
      { pos: [-8, 5, -5], rot: [0, Math.PI / 2.5, 0], size: [9, 4], color: '#60a5fa', power: 3.5 },
      { pos: [0, 8.5, 0], rot: [Math.PI / 2, 0, 0], size: [12, 6], color: '#fde68a', power: 3.2 }
    ]
  },
  {
    id: 'whitebox',
    name: 'Studio Whitebox',
    bg: '#1e293b',
    floor: '#263348',
    ambient: 0.85,
    keyColor: '#ffffff',
    keyIntensity: 2.0,
    panels: [
      { pos: [0, 8, 0], rot: [Math.PI / 2, 0, 0], size: [16, 16], color: '#ffffff', power: 4.5 },
      { pos: [9, 4, 0], rot: [0, -Math.PI / 2, 0], size: [12, 6], color: '#f8fafc', power: 3.5 },
      { pos: [-9, 4, 0], rot: [0, Math.PI / 2, 0], size: [12, 6], color: '#f8fafc', power: 3.5 }
    ]
  },
  {
    id: 'dark',
    name: 'Dark Spotlight',
    bg: '#04060b',
    floor: '#070a12',
    ambient: 0.16,
    keyColor: '#f8fafc',
    keyIntensity: 2.85,
    panels: [
      { pos: [0, 8.5, 1], rot: [Math.PI / 2, 0, 0], size: [8, 2.2], color: '#ffffff', power: 7.5 },
      { pos: [-8, 2.5, -5], rot: [0, Math.PI / 3, 0], size: [5, 1.4], color: '#38bdf8', power: 3.5 }
    ]
  }
];

const PBR_MATERIAL_PRESETS = [
  { id: 'crimson', name: 'Crimson Paint', swatch: '#dc2626', patch: { color: '#dc2626', metalness: 0.35, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.05, transmission: 0, sheen: 0, iridescence: 0.12, emissive: '#000000', emissiveIntensity: 0, opacity: 1, normalStyle: 'flakes' } },
  { id: 'cyan', name: 'Chameleon Cyan', swatch: '#06b6d4', patch: { color: '#06b6d4', metalness: 0.55, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.04, transmission: 0, sheen: 0, iridescence: 0.72, emissive: '#000000', emissiveIntensity: 0, opacity: 1, normalStyle: 'flakes' } },
  { id: 'glass', name: 'Crystal Glass', swatch: '#38bdf8', patch: { color: '#0f172a', metalness: 0.05, roughness: 0.04, clearcoat: 1.0, clearcoatRoughness: 0.02, transmission: 0.88, ior: 1.52, sheen: 0, iridescence: 0.1, emissive: '#000000', emissiveIntensity: 0, opacity: 0.85, normalStyle: 'none' } },
  { id: 'carbon', name: 'Carbon Fiber', swatch: '#1f2937', patch: { color: '#1e242d', metalness: 0.3, roughness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.12, transmission: 0, sheen: 0, iridescence: 0, emissive: '#000000', emissiveIntensity: 0, opacity: 1, normalStyle: 'carbon' } },
  { id: 'chrome', name: 'Brushed Chrome', swatch: '#e2e8f0', patch: { color: '#e2e8f0', metalness: 0.96, roughness: 0.16, clearcoat: 0.25, clearcoatRoughness: 0.1, transmission: 0, sheen: 0, iridescence: 0, emissive: '#000000', emissiveIntensity: 0, opacity: 1, normalStyle: 'none' } },
  { id: 'alcantara', name: 'Alcantara Suede', swatch: '#334155', patch: { color: '#27272a', metalness: 0.02, roughness: 0.88, clearcoat: 0, clearcoatRoughness: 0.5, transmission: 0, sheen: 0.85, iridescence: 0, emissive: '#000000', emissiveIntensity: 0, opacity: 1, normalStyle: 'none' } },
  { id: 'led_w', name: 'LED White', swatch: '#fef08a', patch: { color: '#ffffff', metalness: 0.1, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05, transmission: 0, sheen: 0, iridescence: 0, emissive: '#fef08a', emissiveIntensity: 2.4, opacity: 1, normalStyle: 'none' } },
  { id: 'led_r', name: 'LED Red', swatch: '#ef4444', patch: { color: '#ef4444', metalness: 0.1, roughness: 0.1, clearcoat: 1.0, clearcoatRoughness: 0.06, transmission: 0, sheen: 0, iridescence: 0, emissive: '#dc2626', emissiveIntensity: 2.2, opacity: 1, normalStyle: 'none' } }
];

const QUICK_COLORS = ['#dc2626', '#06b6d4', '#10b981', '#eab308', '#f8fafc', '#18181b', '#a855f7', '#f97316'];

const MULTI_VIEW_SLOTS = [
  { id: 'front', label: 'Front', hint: '+Z' },
  { id: 'back', label: 'Back', hint: '-Z' },
  { id: 'right', label: 'Right', hint: '+X' },
  { id: 'left', label: 'Left', hint: '-X' },
  { id: 'top', label: 'Top', hint: '+Y' },
  { id: 'bottom', label: 'Bottom', hint: '-Y' }
];

// ============================================================================
// 2. HARDWARE EVALUATION & PROCEDURAL HDRI / NORMAL MAPS
// ============================================================================

function detectBrowserWebGLHardware() {
  let rendererName = 'Unknown GPU (Browser Sandbox)';
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) rendererName = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || rendererName;
    }
  } catch {
    // ignore
  }
  const hasNvidia = /nvidia|rtx|gtx|geforce/i.test(rendererName);
  const isRtx3050 = /3050/i.test(rendererName);
  const ramGb = typeof navigator !== 'undefined' && navigator.deviceMemory ? navigator.deviceMemory : 8;
  const cores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
  return {
    os: typeof navigator !== 'undefined' ? navigator.platform || 'Unknown OS' : 'Unknown OS',
    gpuName: rendererName,
    hasNvidia,
    vramTotalGb: isRtx3050 ? 6 : hasNvidia ? 8 : 0,
    ramTotalGb: ramGb,
    cpuCores: cores,
    diskFreeGb: null,
    cudaVersion: hasNvidia ? 'Detected via WebGL (Start Manager for exact scan)' : 'None'
  };
}

function evaluateEnginesForHardware(hw) {
  const vram = Number(hw?.vramTotalGb || 0);
  const ram = Number(hw?.ramTotalGb || 8);
  const hasCuda = Boolean(hw?.hasNvidia) && vram >= 3.5;

  return AI_ENGINE_CATALOG.map((eng) => {
    let badge = 'TOO HEAVY';
    let tone = 'rose';
    let reason = '';
    let etaRange = eng.etaCpuSec;
    let canRun = false;
    let modeHint = 'Use Colab T4';

    if (eng.id === 'triposr') {
      if (hasCuda) {
        badge = vram < 8 ? 'BEST MATCH (FAST)' : 'INSTANT';
        tone = 'emerald';
        canRun = true;
        etaRange = vram >= 8 ? [5, 12] : [9, 22];
        modeHint = 'CUDA FP16';
        reason = `Fastest & safest match for ${hw.gpuName} (${vram.toFixed(1)}GB VRAM, ${ram.toFixed(0)}GB RAM). Also pairs smoothly with SDXL-Turbo Text-to-3D.`;
      } else {
        badge = 'CPU MODE READY';
        tone = 'amber';
        canRun = true;
        etaRange = ram >= 8 ? [180, 420] : [300, 600];
        modeHint = 'CPU Thread-Guard';
        reason = 'Optimized for low-end / CPU-only laptops (leaves 1 CPU core free so OS never hangs). For ~15s speed, connect Free Google Colab T4.';
      }
    } else if (eng.id === 'hunyuan3d') {
      if (hasCuda && vram >= 10) {
        badge = 'BEST MATCH (HIGH DETAIL)';
        tone = 'emerald';
        canRun = true;
        etaRange = [25, 65];
        modeHint = 'CUDA Full FP16';
        reason = 'Ample VRAM for Hunyuan3D-2mini with crisp geometry & fast inference.';
      } else if (hasCuda && vram >= 3.8 && ram >= 10) {
        badge = 'LOW-VRAM READY (mmgp)';
        tone = 'cyan';
        canRun = true;
        etaRange = vram >= 5.5 ? [45, 105] : [70, 150];
        modeHint = 'mmgp Low-VRAM Offload';
        reason = `Runs on ${hw.gpuName} + ${ram.toFixed(0)}GB RAM using mmgp offloading (enable a 16GB SSD Pagefile on Windows 11 for stability).`;
      } else {
        badge = 'USE FREE COLAB T4';
        tone = 'rose';
        reason = 'Requires an NVIDIA CUDA GPU (>=4GB VRAM). Use the included Free Google Colab T4 notebook on CPU-only laptops.';
      }
    } else if (eng.id === 'triposg') {
      if (hasCuda && vram >= 8) {
        badge = 'GREAT MATCH';
        tone = 'emerald';
        canRun = true;
        etaRange = [22, 55];
        modeHint = 'CUDA FP16';
        reason = 'Clean, sharp high-poly geometry on 8GB+ VRAM GPUs.';
      } else if (hasCuda && vram >= 5.5 && ram >= 12) {
        badge = 'TIGHT OFFLOAD';
        tone = 'amber';
        canRun = true;
        etaRange = [60, 130];
        modeHint = 'Sequential Offload';
        reason = 'Runs on 6GB VRAM with CPU offload; close heavy browser tabs during generation.';
      } else {
        badge = 'TOO HEAVY';
        tone = 'rose';
        reason = 'Requires at least 6–8GB NVIDIA VRAM and 12–16GB RAM.';
      }
    } else {
      if (hasCuda && vram >= 15.5) {
        badge = 'BEST MATCH (4K PBR)';
        tone = 'emerald';
        canRun = true;
        etaRange = [18, 40];
        modeHint = 'CUDA Native 4B';
        reason = 'Full workstation capability for Microsoft TRELLIS 4B + native PBR textures.';
      } else if (hasCuda && vram >= 11.5 && ram >= 24) {
        badge = 'RAM OFFLOAD';
        tone = 'amber';
        canRun = true;
        etaRange = [65, 130];
        modeHint = 'RAM Offload';
        reason = 'Supported with 12GB VRAM + 24GB system RAM via offloading.';
      } else {
        badge = 'NEEDS 16GB+ VRAM';
        tone = 'rose';
        reason = 'Requires 16GB+ VRAM. For mid-range or CPU laptops, use TripoSR, Hunyuan3D mmgp, or Colab.';
      }
    }
    return { ...eng, badge, tone, reason, etaRange, canRun, modeHint };
  });
}

function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function formatEtaLabel(range) {
  if (!Array.isArray(range)) return '~30s';
  const [lo, hi] = range;
  return hi < 90 ? `~${lo}–${hi}s` : `~${Math.max(1, Math.round(lo / 60))}–${Math.max(2, Math.round(hi / 60))}m`;
}

function createStudioEnvironment(renderer, presetId) {
  const preset = STUDIO_HDRI_PRESETS.find((p) => p.id === presetId) || STUDIO_HDRI_PRESETS[0];
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(preset.bg);
  const domeGeo = new THREE.SphereGeometry(18, 32, 16);
  const domeMat = new THREE.MeshBasicMaterial({ color: preset.bg, side: THREE.BackSide });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  preset.panels.forEach((p) => {
    const col = new THREE.Color(p.color).multiplyScalar(p.power);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(p.size[0], p.size[1]),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
    );
    panel.position.set(p.pos[0], p.pos[1], p.pos[2]);
    panel.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    envScene.add(panel);
  });

  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: preset.floor, side: THREE.DoubleSide })
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = -2;
  envScene.add(floorBounce);

  const renderTarget = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  domeGeo.dispose();
  domeMat.dispose();
  return { renderTarget, preset };
}

function createProceduralNormalMaps() {
  const fc = document.createElement('canvas');
  fc.width = 256;
  fc.height = 256;
  const fctx = fc.getContext('2d');
  const fimg = fctx.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const idx = i * 4;
    const fl = Math.random() > 0.65;
    fimg.data[idx] = fl ? 116 + Math.floor(Math.random() * 24) : 128;
    fimg.data[idx + 1] = fl ? 116 + Math.floor(Math.random() * 24) : 128;
    fimg.data[idx + 2] = 250;
    fimg.data[idx + 3] = 255;
  }
  fctx.putImageData(fimg, 0, 0);
  const flakes = new THREE.CanvasTexture(fc);
  flakes.wrapS = flakes.wrapT = THREE.RepeatWrapping;
  flakes.repeat.set(16, 16);

  const cc = document.createElement('canvas');
  cc.width = 128;
  cc.height = 128;
  const cctx = cc.getContext('2d');
  cctx.fillStyle = 'rgb(128,128,255)';
  cctx.fillRect(0, 0, 128, 128);
  const cell = 16;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const d = (x / cell + y / cell) % 2 === 0;
      const g = d ? cctx.createLinearGradient(x, y, x + cell, y) : cctx.createLinearGradient(x, y, x, y + cell);
      g.addColorStop(0, d ? 'rgb(96,128,245)' : 'rgb(128,96,245)');
      g.addColorStop(0.5, 'rgb(128,128,255)');
      g.addColorStop(1, d ? 'rgb(160,128,245)' : 'rgb(128,160,245)');
      cctx.fillStyle = g;
      cctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
    }
  }
  const carbon = new THREE.CanvasTexture(cc);
  carbon.wrapS = carbon.wrapT = THREE.RepeatWrapping;
  carbon.repeat.set(22, 22);
  return { flakes, carbon };
}

function readMaterialSnapshot(mat) {
  if (!mat) return null;
  return {
    name: mat.name || 'Default Material',
    color: mat.color ? '#' + mat.color.getHexString() : '#cccccc',
    metalness: mat.metalness ?? 0.2,
    roughness: mat.roughness ?? 0.5,
    clearcoat: mat.clearcoat ?? 0,
    clearcoatRoughness: mat.clearcoatRoughness ?? 0.08,
    transmission: mat.transmission ?? 0,
    ior: mat.ior ?? 1.5,
    sheen: mat.sheen ?? 0,
    iridescence: mat.iridescence ?? 0,
    emissive: mat.emissive ? '#' + mat.emissive.getHexString() : '#000000',
    emissiveIntensity: mat.emissiveIntensity ?? 0,
    opacity: mat.opacity ?? 1.0
  };
}

// ============================================================================
// 3. MAIN APPLICATION — 3D-ROCK STUDIO v2.0 (100% ENGLISH • MIT)
// ============================================================================

export default function App() {
  const mountRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const composerRef = useRef(null);
  const bloomPassRef = useRef(null);
  const envTargetRef = useRef(null);
  const modelRootRef = useRef(null);
  const floorRef = useRef(null);
  const gridRef = useRef(null);
  const keyLightRef = useRef(null);
  const ambientLightRef = useRef(null);
  const normalMapsRef = useRef(null);
  const meshMapRef = useRef(new Map());
  const originalMatsRef = useRef(new Map());
  const glbInputRef = useRef(null);
  const slotInputsRef = useRef({});
  const pollTimerRef = useRef(null);
  const stopwatchRef = useRef(null);

  const [projectName, setProjectName] = useState('3D_ROCK_Project');
  const [sourceLabel, setSourceLabel] = useState('No 3D Model Loaded (Blank Stage)');
  const [isLoadingGlb, setIsLoadingGlb] = useState(false);
  const [isDraggingGlb, setIsDraggingGlb] = useState(false);

  const [meshEntries, setMeshEntries] = useState([]);
  const [selectedUuid, setSelectedUuid] = useState(null);
  const [selectedMatState, setSelectedMatState] = useState(null);
  const [applyToSharedMat, setApplyToSharedMat] = useState(true);
  const [outlinerQuery, setOutlinerQuery] = useState('');
  const [bboxDims, setBboxDims] = useState({ x: 0, y: 0, z: 0 });
  const [sceneStats, setSceneStats] = useState({ meshes: 0, materials: 0, tris: 0, verts: 0 });

  const [modelScale, setModelScale] = useState(1.0);
  const [modelRotY, setModelRotY] = useState(0);
  const [envPreset, setEnvPreset] = useState('softbox');
  const [renderMode, setRenderMode] = useState('pbr');
  const [exposure, setExposure] = useState(1.18);
  const [bloomStrength, setBloomStrength] = useState(0.32);
  const [showFloor, setShowFloor] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [autoRotate, setAutoRotate] = useState(false);

  const [managerBaseUrl, setManagerBaseUrl] = useState('http://127.0.0.1:8000');
  const [managerOnline, setManagerOnline] = useState(false);
  const [sessionToken, setSessionToken] = useState('');
  const [isScanningHw, setIsScanningHw] = useState(false);
  const [vaultPath, setVaultPath] = useState('./.rock_vault (App-Isolated)');
  const [hardwareInfo, setHardwareInfo] = useState(() => detectBrowserWebGLHardware());
  const [engineStatuses, setEngineStatuses] = useState({
    triposr: { installed: false, installing: false, progress: 0, log: '' },
    hunyuan3d: { installed: false, installing: false, progress: 0, log: '' },
    triposg: { installed: false, installing: false, progress: 0, log: '' },
    trellis2: { installed: false, installing: false, progress: 0, log: '' }
  });
  const [activeEngineId, setActiveEngineId] = useState('triposr');
  const [computeMode, setComputeMode] = useState('auto');
  const [showEngineModal, setShowEngineModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);

  const [leftTab, setLeftTab] = useState('ai');
  const [rightTab, setRightTab] = useState('pbr');
  const [aiMode, setAiMode] = useState('text');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiViews, setAiViews] = useState({ front: null, back: null, right: null, left: null, top: null, bottom: null });
  const [conceptPreviewUrl, setConceptPreviewUrl] = useState('');
  const [timeoutSec, setTimeoutSec] = useState(180);
  const [activeJob, setActiveJob] = useState(null);
  const [statusLog, setStatusLog] = useState('3D-ROCK v2.0 (MIT) ready • Scanning hardware & Private Vault Manager...');

  const evaluatedEngines = useMemo(() => evaluateEnginesForHardware(hardwareInfo), [hardwareInfo]);
  const activeEngineMeta = useMemo(
    () => evaluatedEngines.find((e) => e.id === activeEngineId) || evaluatedEngines[0],
    [evaluatedEngines, activeEngineId]
  );

  const buildHeaders = useCallback(
    (extra = {}) => {
      const h = { 'X-Rock-App': '3D-ROCK-v2.0', ...extra };
      if (sessionToken) h['X-Rock-Token'] = sessionToken;
      return h;
    },
    [sessionToken]
  );

  const scanHardwareAndEngines = useCallback(
    async (silent = false) => {
      setIsScanningHw(true);
      const base = managerBaseUrl.replace(/\/+$/, '');
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 1800);
        const res = await fetch(`${base}/api/system-scan`, {
          headers: { 'X-Rock-App': '3D-ROCK-v2.0' },
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        setManagerOnline(true);
        if (data.session_token) setSessionToken(data.session_token);
        if (data.vault_path) setVaultPath(data.vault_path);

        const hw = {
          os: data.os || 'Windows 11',
          gpuName: data.gpu?.name || 'CPU-Only (No NVIDIA CUDA)',
          hasNvidia: Boolean(data.gpu?.has_nvidia),
          vramTotalGb: Number(data.gpu?.vram_total_gb || 0),
          ramTotalGb: Number(data.ram?.total_gb || 8),
          cpuCores: Number(data.cpu?.cores || 4),
          diskFreeGb: Number(data.disk?.free_gb || 0),
          cudaVersion: data.gpu?.cuda_version || 'None'
        };
        setHardwareInfo(hw);

        if (data.engines) setEngineStatuses(data.engines);
        if (data.active_engine) {
          setActiveEngineId(data.active_engine);
        } else {
          const ranked = evaluateEnginesForHardware(hw);
          const best = ranked.find((e) => e.tone === 'emerald') || ranked.find((e) => e.canRun);
          if (best) setActiveEngineId(best.id);
        }

        if (!hw.hasNvidia) {
          setTimeoutSec(600);
          setComputeMode('cpu_potato');
        } else if (hw.vramTotalGb < 8) {
          setTimeoutSec(180);
          setComputeMode('low_vram');
        } else {
          setTimeoutSec(120);
          setComputeMode('auto');
        }

        if (!silent) {
          setStatusLog(`Local Vault Connected • ${hw.gpuName} (${hw.vramTotalGb.toFixed(1)}GB VRAM) • ${hw.ramTotalGb.toFixed(0)}GB RAM.`);
        }
      } catch {
        setManagerOnline(false);
        setHardwareInfo(detectBrowserWebGLHardware());
        if (!silent) {
          setStatusLog('Local Manager offline • PBR Showroom is 100% active. Run rock_manager.py to enable local AI engines.');
        }
      } finally {
        setIsScanningHw(false);
      }
    },
    [managerBaseUrl]
  );

  useEffect(() => {
    scanHardwareAndEngines(true);
  }, [scanHardwareAndEngines]);

  const anyEngineInstalling = useMemo(
    () => Object.values(engineStatuses).some((s) => s?.installing),
    [engineStatuses]
  );

  useEffect(() => {
    if (!managerOnline || !anyEngineInstalling) return;
    const base = managerBaseUrl.replace(/\/+$/, '');
    const id = setInterval(async () => {
      try {
        const res = await fetch(`${base}/api/engines/status`, { headers: buildHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (data.engines) setEngineStatuses(data.engines);
          if (data.active_engine) setActiveEngineId(data.active_engine);
        }
      } catch {
        // ignore
      }
    }, 1500);
    return () => clearInterval(id);
  }, [managerOnline, anyEngineInstalling, managerBaseUrl, buildHeaders]);

  const handleInstallEngine = async (engineId) => {
    if (!managerOnline) {
      setShowEngineModal(true);
      setStatusLog('Start rock_manager.py on your machine first to enable 1-click Vault installation.');
      return;
    }
    const base = managerBaseUrl.replace(/\/+$/, '');
    try {
      setEngineStatuses((p) => ({
        ...p,
        [engineId]: { ...p[engineId], installing: true, progress: 3, log: 'Initializing Private Vault (.rock_vault)...' }
      }));
      const res = await fetch(`${base}/api/engines/${engineId}/install`, {
        method: 'POST',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ computeMode })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setStatusLog(`Installing "${engineId}" + SDXL-Turbo dependencies inside .rock_vault/...`);
    } catch (err) {
      setStatusLog(`Install error (${engineId}): ${err.message}`);
      setEngineStatuses((p) => ({ ...p, [engineId]: { ...p[engineId], installing: false } }));
    }
  };

  const handleActivateEngine = async (engineId) => {
    setActiveEngineId(engineId);
    if (!managerOnline) return;
    const base = managerBaseUrl.replace(/\/+$/, '');
    try {
      const res = await fetch(`${base}/api/engines/${engineId}/activate`, {
        method: 'POST',
        headers: buildHeaders({ 'Content-Type': 'application/json' })
      });
      if (res.ok) setStatusLog(`Activated engine: ${engineId} (Private Vault ready).`);
    } catch {
      // ignore
    }
  };

  const handleUninstallEngine = async (engineId) => {
    if (!managerOnline) return;
    const base = managerBaseUrl.replace(/\/+$/, '');
    try {
      const res = await fetch(`${base}/api/engines/${engineId}`, { method: 'DELETE', headers: buildHeaders() });
      if (res.ok) {
        setEngineStatuses((p) => ({ ...p, [engineId]: { installed: false, installing: false, progress: 0, log: 'Removed.' } }));
        setStatusLog(`Removed "${engineId}" cleanly from .rock_vault/.`);
      }
    } catch (err) {
      setStatusLog(`Uninstall error: ${err.message}`);
    }
  };

  const mountModelToScene = useCallback((loadedGroup, title) => {
    const root = modelRootRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!root) return;

    while (root.children.length > 0) {
      const child = root.children[0];
      child.traverse((obj) => {
        if (obj.isMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      root.remove(child);
    }
    meshMapRef.current.clear();
    originalMatsRef.current.clear();

    root.scale.set(1, 1, 1);
    root.rotation.set(0, 0, 0);
    setModelScale(1.0);
    setModelRotY(0);

    loadedGroup.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(loadedGroup);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
    if (Number.isFinite(maxDim) && maxDim > 0 && (maxDim > 12 || maxDim < 0.35)) {
      loadedGroup.scale.multiplyScalar(4.2 / maxDim);
    }

    loadedGroup.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(loadedGroup);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    loadedGroup.position.set(loadedGroup.position.x - center.x, loadedGroup.position.y - box.min.y, loadedGroup.position.z - center.z);
    loadedGroup.updateMatrixWorld(true);

    const entries = [];
    const matNames = new Set();
    let totalTris = 0;
    let totalVerts = 0;
    let meshIdx = 0;

    loadedGroup.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        meshIdx++;
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (!obj.name) obj.name = `Mesh_${meshIdx}`;

        const baseMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (baseMat) {
          if (typeof baseMat.envMapIntensity === 'number') baseMat.envMapIntensity = Math.max(baseMat.envMapIntensity, 1.2);
          originalMatsRef.current.set(obj.uuid, obj.material);
          matNames.add(baseMat.name || baseMat.uuid);
        }

        const verts = obj.geometry.attributes.position?.count || 0;
        const tris = obj.geometry.index ? obj.geometry.index.count / 3 : verts / 3;
        totalTris += tris;
        totalVerts += verts;

        meshMapRef.current.set(obj.uuid, obj);
        entries.push({
          uuid: obj.uuid,
          name: obj.name,
          materialName: baseMat?.name || 'Default Material',
          tris: Math.round(tris),
          verts,
          visible: obj.visible,
          matSnap: readMaterialSnapshot(baseMat)
        });
      }
    });

    root.add(loadedGroup);
    setSourceLabel(title);
    setMeshEntries(entries);
    setBboxDims({ x: Number.isFinite(size.x) ? size.x : 0, y: Number.isFinite(size.y) ? size.y : 0, z: Number.isFinite(size.z) ? size.z : 0 });
    setSceneStats({ meshes: entries.length, materials: matNames.size, tris: Math.round(totalTris), verts: totalVerts });
    setRenderMode('pbr');

    if (entries.length > 0) {
      setSelectedUuid(entries[0].uuid);
      setSelectedMatState(entries[0].matSnap);
    } else {
      setSelectedUuid(null);
      setSelectedMatState(null);
    }

    if (camera && controls) {
      const span = Math.max(size.x, size.y, size.z, 1.5);
      camera.position.set(span * 0.92, span * 0.46, span * 0.98);
      controls.target.set(0, Math.max(0.35, size.y * 0.42), 0);
      controls.update();
    }
    setStatusLog(`Loaded "${title}" — ${entries.length} mesh(es), ${Math.round(totalTris).toLocaleString()} tris.`);
  }, []);

  const handleLoadGlbBuffer = useCallback(
    async (arrayBuffer, filename) => {
      setIsLoadingGlb(true);
      try {
        const loader = new GLTFLoader();
        const dracoLoader = new DRACOLoader();
        dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
        loader.setDRACOLoader(dracoLoader);
        const gltf = await new Promise((resolve, reject) => loader.parse(arrayBuffer, '', resolve, reject));
        setProjectName(filename.replace(/\.(glb|gltf)$/i, '').replace(/\s+/g, '_'));
        mountModelToScene(gltf.scene, filename);
        dracoLoader.dispose();
      } catch (err) {
        setStatusLog(`Failed to load "${filename}": ${err?.message || err}`);
      } finally {
        setIsLoadingGlb(false);
      }
    },
    [mountModelToScene]
  );

  const handleLoadGlbFile = async (file) => {
    if (!file) return;
    await handleLoadGlbBuffer(await file.arrayBuffer(), file.name);
  };

  const stopJobTimers = useCallback(() => {
    if (pollTimerRef.current) { clearInterval(pollTimerRef.current); pollTimerRef.current = null; }
    if (stopwatchRef.current) { clearInterval(stopwatchRef.current); stopwatchRef.current = null; }
  }, []);

  useEffect(() => () => stopJobTimers(), [stopJobTimers]);

  const handleCancelJob = async () => {
    if (activeJob?.id) {
      try {
        await fetch(`${managerBaseUrl.replace(/\/+$/, '')}/api/jobs/${activeJob.id}/cancel`, { method: 'POST', headers: buildHeaders() });
      } catch {
        // ignore
      }
    }
    stopJobTimers();
    setActiveJob(null);
    setStatusLog('Generation cancelled & GPU VRAM flushed.');
  };

  const handleGenerateAi3D = async () => {
    const filledViews = Object.entries(aiViews).filter(([, v]) => Boolean(v));
    if (aiMode === 'image' && filledViews.length === 0) {
      setStatusLog('Upload at least 1 reference image (1–6 angles) first.');
      return;
    }
    if (aiMode === 'text' && !aiPrompt.trim()) {
      setStatusLog('Enter a 3D object prompt first for SDXL-Turbo Text-to-3D.');
      return;
    }
    if (!managerOnline) {
      setShowEngineModal(true);
      setStatusLog('Local Manager offline. Run start_windows.bat / rock_manager.py or connect Free Colab T4.');
      return;
    }

    const base = managerBaseUrl.replace(/\/+$/, '');
    stopJobTimers();
    setConceptPreviewUrl('');
    setActiveJob({ id: null, status: 'starting', stage: 1, stageText: 'Dispatching to Private Vault Worker...', progress: 5, elapsedSec: 0 });

    try {
      const res = await fetch(`${base}/api/generate`, {
        method: 'POST',
        headers: buildHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          project_name: projectName,
          engine: activeEngineId,
          mode: aiMode,
          prompt: aiPrompt.trim(),
          views: Object.fromEntries(filledViews),
          timeout_sec: timeoutSec,
          compute_mode: computeMode
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

      const jobId = data.job_id;
      const startTime = Date.now();
      let conceptFetched = false;

      setActiveJob((p) => ({ ...p, id: jobId, status: 'running', progress: 10 }));

      stopwatchRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        setActiveJob((p) => (p ? { ...p, elapsedSec: elapsed } : null));
        if (elapsed >= timeoutSec + 5) {
          handleCancelJob();
          setStatusLog(`Timeout limit (${timeoutSec}s) reached. Worker stopped automatically.`);
        }
      }, 1000);

      pollTimerRef.current = setInterval(async () => {
        try {
          const jRes = await fetch(`${base}/api/jobs/${jobId}`, { headers: buildHeaders() });
          if (!jRes.ok) return;
          const jData = await jRes.json();

          if (jData.has_concept && !conceptFetched) {
            conceptFetched = true;
            try {
              const cRes = await fetch(`${base}/api/jobs/${jobId}/concept.png`, { headers: buildHeaders() });
              if (cRes.ok) {
                const cBlob = await cRes.blob();
                setConceptPreviewUrl(URL.createObjectURL(cBlob));
              }
            } catch {
              // ignore preview error
            }
          }

          setActiveJob((p) =>
            p ? { ...p, status: jData.status, stage: jData.stage || p.stage, stageText: jData.stage_text || p.stageText, progress: Number(jData.progress ?? p.progress) } : null
          );

          if (jData.status === 'completed') {
            stopJobTimers();
            const glbRes = await fetch(`${base}/api/jobs/${jobId}/result.glb`, { headers: buildHeaders() });
            if (!glbRes.ok) throw new Error('Failed to fetch generated .GLB.');
            await handleLoadGlbBuffer(await glbRes.arrayBuffer(), `${projectName}_${activeEngineId}.glb`);
            setActiveJob(null);
          } else if (['failed', 'timeout', 'cancelled'].includes(jData.status)) {
            stopJobTimers();
            setActiveJob(null);
            setStatusLog(`Job ${jData.status.toUpperCase()}: ${jData.error || 'Stopped.'}`);
          }
        } catch {
          // wait for next poll
        }
      }, 1200);
    } catch (err) {
      stopJobTimers();
      setActiveJob(null);
      setStatusLog(`Generation failed: ${err.message}`);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b0f19');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 120);
    camera.position.set(3.8, 1.85, 4.1);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.45, 0.88);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    composerRef.current = composer;
    bloomPassRef.current = bloomPass;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 0.56, 0);
    controls.autoRotateSpeed = 0.85;
    controls.update();
    controlsRef.current = controls;

    const ambient = new THREE.AmbientLight('#ffffff', 0.42);
    scene.add(ambient);
    ambientLightRef.current = ambient;

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.25);
    keyLight.position.set(5.5, 9.0, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const floorGeo = new THREE.CircleGeometry(14, 64);
    const floorMat = new THREE.MeshPhysicalMaterial({ color: '#111827', roughness: 0.28, metalness: 0.18, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.8 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.001;
    floor.receiveShadow = true;
    scene.add(floor);
    floorRef.current = floor;

    const grid = new THREE.GridHelper(12, 32, '#a855f7', '#1e293b');
    grid.position.y = 0.001;
    scene.add(grid);
    gridRef.current = grid;

    const { renderTarget } = createStudioEnvironment(renderer, 'softbox');
    scene.environment = renderTarget.texture;
    envTargetRef.current = renderTarget;

    const normalMaps = createProceduralNormalMaps();
    normalMapsRef.current = normalMaps;

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    modelRootRef.current = modelRoot;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onDown = (e) => { downX = e.clientX; downY = e.clientY; };
    const onUp = (e) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hitMesh = raycaster.intersectObjects(modelRoot.children, true).find((h) => h.object?.isMesh && h.object.visible)?.object;
      if (hitMesh) {
        setSelectedUuid(hitMesh.uuid);
        const orig = originalMatsRef.current.get(hitMesh.uuid) || hitMesh.material;
        setSelectedMatState(readMaterialSnapshot(Array.isArray(orig) ? orig[0] : orig));
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      composer.render();
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      if (envTargetRef.current) envTargetRef.current.dispose();
      normalMaps.flakes.dispose();
      normalMaps.carbon.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      controls.dispose();
      composer.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    if (!renderer || !scene) return;
    if (envTargetRef.current) envTargetRef.current.dispose();
    const { renderTarget, preset } = createStudioEnvironment(renderer, envPreset);
    scene.environment = renderTarget.texture;
    scene.background = new THREE.Color(preset.bg);
    envTargetRef.current = renderTarget;
    if (floorRef.current?.material) floorRef.current.material.color.set(preset.floor);
    if (ambientLightRef.current) ambientLightRef.current.intensity = preset.ambient;
    if (keyLightRef.current) { keyLightRef.current.color.set(preset.keyColor); keyLightRef.current.intensity = preset.keyIntensity; }
  }, [envPreset]);

  useEffect(() => { if (rendererRef.current) rendererRef.current.toneMappingExposure = exposure; }, [exposure]);
  useEffect(() => { if (bloomPassRef.current) bloomPassRef.current.strength = bloomStrength; }, [bloomStrength]);
  useEffect(() => { if (floorRef.current) floorRef.current.visible = showFloor; }, [showFloor]);
  useEffect(() => { if (gridRef.current) gridRef.current.visible = showGrid; }, [showGrid]);
  useEffect(() => { if (controlsRef.current) controlsRef.current.autoRotate = autoRotate; }, [autoRotate]);
  useEffect(() => {
    if (modelRootRef.current) {
      modelRootRef.current.scale.setScalar(modelScale);
      modelRootRef.current.rotation.y = (modelRotY * Math.PI) / 180;
    }
  }, [modelScale, modelRotY]);

  useEffect(() => {
    const clayMat = renderMode === 'clay' ? new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65, metalness: 0.05 }) : null;
    const normalMat = renderMode === 'normal' ? new THREE.MeshNormalMaterial() : null;
    meshMapRef.current.forEach((mesh, uuid) => {
      const orig = originalMatsRef.current.get(uuid);
      if (!orig) return;
      if (renderMode === 'clay') mesh.material = clayMat;
      else if (renderMode === 'normal') mesh.material = normalMat;
      else {
        mesh.material = orig;
        (Array.isArray(orig) ? orig : [orig]).forEach((m) => { if (m && 'wireframe' in m) { m.wireframe = renderMode === 'wire'; m.needsUpdate = true; } });
      }
    });
    return () => { clayMat?.dispose(); normalMat?.dispose(); };
  }, [renderMode, meshEntries.length]);

  const handleClearScene = useCallback(() => {
    const root = modelRootRef.current;
    if (root) {
      while (root.children.length > 0) {
        const c = root.children[0];
        c.traverse((o) => {
          if (o.isMesh) {
            o.geometry?.dispose();
            if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
            else o.material?.dispose();
          }
        });
        root.remove(c);
      }
      root.scale.set(1, 1, 1);
      root.rotation.set(0, 0, 0);
    }
    meshMapRef.current.clear();
    originalMatsRef.current.clear();
    setProjectName('3D_ROCK_Project');
    setSourceLabel('No 3D Model Loaded (Blank Stage)');
    setMeshEntries([]);
    setSelectedUuid(null);
    setSelectedMatState(null);
    setBboxDims({ x: 0, y: 0, z: 0 });
    setSceneStats({ meshes: 0, materials: 0, tris: 0, verts: 0 });
    setModelScale(1.0);
    setModelRotY(0);
    setRenderMode('pbr');
    setStatusLog('Stage cleared • Drop a .GLB or generate a new 3D model via AI 3D Studio.');
  }, []);

  const updateSelectedMaterial = (patch) => {
    if (!selectedUuid) return;
    const primaryMesh = meshMapRef.current.get(selectedUuid);
    if (!primaryMesh) return;
    const primaryOrig = originalMatsRef.current.get(selectedUuid) || primaryMesh.material;
    const primaryMat = Array.isArray(primaryOrig) ? primaryOrig[0] : primaryOrig;
    const sharedMatName = primaryMat?.name;

    const targets = [];
    if (applyToSharedMat && sharedMatName) {
      meshMapRef.current.forEach((m, u) => {
        const om = originalMatsRef.current.get(u) || m.material;
        const first = Array.isArray(om) ? om[0] : om;
        if (first && first.name === sharedMatName) targets.push(m);
      });
    } else targets.push(primaryMesh);

    const needsPhysical = ['clearcoat', 'clearcoatRoughness', 'transmission', 'ior', 'sheen', 'iridescence'].some((k) => k in patch);
    const visited = new Set();
    let updatedSnap = null;

    targets.forEach((mesh) => {
      let matObj = originalMatsRef.current.get(mesh.uuid) || mesh.material;
      let mat = Array.isArray(matObj) ? matObj[0] : matObj;
      if (!mat) return;
      if (needsPhysical && !mat.isMeshPhysicalMaterial) {
        const up = new THREE.MeshPhysicalMaterial({
          name: mat.name || 'Rock_PBR',
          color: mat.color ? mat.color.clone() : new THREE.Color('#cccccc'),
          map: mat.map || null,
          normalMap: mat.normalMap || null,
          roughnessMap: mat.roughnessMap || null,
          metalnessMap: mat.metalnessMap || null,
          metalness: mat.metalness ?? 0.2,
          roughness: mat.roughness ?? 0.45,
          transparent: mat.transparent ?? false,
          opacity: mat.opacity ?? 1.0,
          side: mat.side ?? THREE.FrontSide,
          envMapIntensity: mat.envMapIntensity ?? 1.35
        });
        if (Array.isArray(matObj)) matObj[0] = up;
        else matObj = up;
        originalMatsRef.current.set(mesh.uuid, matObj);
        if (renderMode === 'pbr' || renderMode === 'wire') mesh.material = matObj;
        mat = up;
      }

      if (!visited.has(mat)) {
        visited.add(mat);
        if (patch.color !== undefined && mat.color) mat.color.set(patch.color);
        if (patch.metalness !== undefined) mat.metalness = patch.metalness;
        if (patch.roughness !== undefined) mat.roughness = patch.roughness;
        if (patch.clearcoat !== undefined && 'clearcoat' in mat) mat.clearcoat = patch.clearcoat;
        if (patch.clearcoatRoughness !== undefined && 'clearcoatRoughness' in mat) mat.clearcoatRoughness = patch.clearcoatRoughness;
        if (patch.transmission !== undefined && 'transmission' in mat) {
          mat.transmission = patch.transmission;
          if (patch.transmission > 0.01) { mat.transparent = true; mat.thickness = 0.025; }
        }
        if (patch.ior !== undefined && 'ior' in mat) mat.ior = patch.ior;
        if (patch.sheen !== undefined && 'sheen' in mat) { mat.sheen = patch.sheen; mat.sheenRoughness = 0.6; }
        if (patch.iridescence !== undefined && 'iridescence' in mat) mat.iridescence = patch.iridescence;
        if (patch.emissive !== undefined && mat.emissive) mat.emissive.set(patch.emissive);
        if (patch.emissiveIntensity !== undefined) mat.emissiveIntensity = patch.emissiveIntensity;
        if (patch.opacity !== undefined) {
          mat.opacity = patch.opacity;
          mat.transparent = patch.opacity < 0.99 || (mat.transmission ?? 0) > 0.01;
        }
        if (patch.normalStyle !== undefined && normalMapsRef.current) {
          if (patch.normalStyle === 'flakes') { mat.normalMap = normalMapsRef.current.flakes; mat.normalScale = new THREE.Vector2(0.08, 0.08); }
          else if (patch.normalStyle === 'carbon') { mat.normalMap = normalMapsRef.current.carbon; mat.normalScale = new THREE.Vector2(0.25, 0.25); }
          else mat.normalMap = null;
        }
        mat.needsUpdate = true;
      }
      if (mesh.uuid === selectedUuid) updatedSnap = readMaterialSnapshot(mat);
    });

    if (updatedSnap) {
      setSelectedMatState(updatedSnap);
      setMeshEntries((prev) => prev.map((e) => (targets.some((t) => t.uuid === e.uuid) ? { ...e, matSnap: updatedSnap } : e)));
    }
  };

  const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportGLB = () => {
    if (!modelRootRef.current || !meshEntries.length) return;
    if (renderMode !== 'pbr') setRenderMode('pbr');
    new GLTFExporter().parse(
      modelRootRef.current,
      (gltf) => { triggerDownload(new Blob([gltf], { type: 'model/gltf-binary' }), `${projectName}.glb`); setStatusLog(`Exported ${projectName}.glb.`); },
      (err) => setStatusLog(`GLB export error: ${err?.message || err}`),
      { binary: true }
    );
  };

  const handleExportOBJ = () => {
    if (!modelRootRef.current || !meshEntries.length) return;
    triggerDownload(new Blob([new OBJExporter().parse(modelRootRef.current)], { type: 'text/plain;charset=utf-8' }), `${projectName}.obj`);
    setStatusLog(`Exported ${projectName}.obj.`);
  };

  const handleSnapshotPng = () => {
    if (!rendererRef.current) return;
    const a = document.createElement('a');
    a.href = rendererRef.current.domElement.toDataURL('image/png');
    a.download = `${projectName}_3DROCK_Render.png`;
    a.click();
    setStatusLog('Captured HD Showroom PNG.');
  };

  const handleUploadAiSlot = (slotId, file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAiViews((p) => ({ ...p, [slotId]: reader.result }));
      setStatusLog(`Loaded [${slotId.toUpperCase()}] view into AI Studio.`);
    };
    reader.readAsDataURL(file);
  };

  const resetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    const span = Math.max(bboxDims.x, bboxDims.y, bboxDims.z, 1.5);
    cameraRef.current.position.set(span * 0.92, span * 0.46, span * 0.98);
    controlsRef.current.target.set(0, Math.max(0.35, bboxDims.y * 0.42), 0);
    controlsRef.current.update();
  };

  const filteredEntries = useMemo(() => {
    const q = outlinerQuery.trim().toLowerCase();
    return q ? meshEntries.filter((e) => e.name.toLowerCase().includes(q) || e.materialName.toLowerCase().includes(q)) : meshEntries;
  }, [meshEntries, outlinerQuery]);

  const selectedEntry = useMemo(() => meshEntries.find((e) => e.uuid === selectedUuid) || null, [meshEntries, selectedUuid]);

  const badgeClass = (tone) =>
    tone === 'emerald'
      ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
      : tone === 'cyan'
      ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-300'
      : tone === 'amber'
      ? 'bg-amber-500/15 border-amber-500/45 text-amber-300'
      : 'bg-rose-500/15 border-rose-500/45 text-rose-300';

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0b0f19] text-slate-100 select-none">
      <input ref={glbInputRef} type="file" accept=".glb,.gltf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleLoadGlbFile(f); e.target.value = ''; }} />

      {/* TOP HEADER */}
      <header className="h-12 shrink-0 flex items-center justify-between gap-2 px-3 bg-[#111827] border-b border-[#1e293b] z-20">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-md bg-gradient-to-br from-rose-500/25 via-purple-500/25 to-cyan-500/25 border border-fuchsia-500/50 flex items-center justify-center shrink-0">
            <Box className="w-4 h-4 text-fuchsia-400" />
          </div>
          <div className="hidden lg:flex items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-[#0b0f19] border border-fuchsia-500/40 text-[10.5px] font-extrabold tracking-wider bg-gradient-to-r from-rose-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
              3D-ROCK v2.0
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-[9.5px] font-bold text-emerald-300 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> MIT
            </span>
          </div>
          <input type="text" value={projectName} onChange={(e) => setProjectName(e.target.value.replace(/\s+/g, '_'))} className="w-28 sm:w-40 px-2 py-1 text-xs bg-[#0b0f19] border border-[#1e293b] focus:border-cyan-500 rounded text-slate-100 focus:outline-none" />
          <button onClick={() => glbInputRef.current?.click()} className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded bg-gradient-to-r from-rose-600 to-fuchsia-600 hover:from-rose-500 hover:to-fuchsia-500 text-white transition shrink-0">
            <FileUp className="w-3.5 h-3.5" />
            <span>{isLoadingGlb ? 'Loading...' : 'Load .GLB'}</span>
          </button>
        </div>

        <div className="hidden xl:flex items-center gap-0.5 bg-[#0b0f19] border border-[#1e293b] rounded-md p-0.5">
          {[{ id: 'pbr', label: 'Final PBR' }, { id: 'clay', label: 'Clay' }, { id: 'normal', label: 'Normals' }, { id: 'wire', label: 'Wireframe' }].map((m) => (
            <button key={m.id} onClick={() => setRenderMode(m.id)} disabled={meshEntries.length === 0} className={`px-2 py-1 rounded text-[11px] font-semibold disabled:opacity-40 transition ${renderMode === m.id ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'}`}>
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button onClick={() => setShowEngineModal(true)} className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded border transition ${managerOnline ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300' : 'bg-amber-500/15 border-amber-500/45 text-amber-300'}`}>
            <Cpu className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline truncate max-w-[165px]">
              {managerOnline ? `Vault Ready • ${activeEngineMeta?.id.toUpperCase()}` : 'AI Engines & Hardware'}
            </span>
          </button>
          {meshEntries.length > 0 && (
            <button onClick={handleClearScene} className="flex items-center px-2 py-1 text-xs rounded bg-[#1e293b] hover:bg-rose-950/60 border border-slate-700 text-slate-300 hover:text-rose-300" title="Clear Stage"><X className="w-3.5 h-3.5" /></button>
          )}
          <button onClick={handleSnapshotPng} disabled={meshEntries.length === 0} className="hidden sm:flex items-center px-2 py-1 text-xs rounded bg-[#1e293b] hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-200" title="Render PNG"><Camera className="w-3.5 h-3.5 text-fuchsia-400" /></button>
          <button onClick={handleExportGLB} disabled={meshEntries.length === 0} className="flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950"><Download className="w-3.5 h-3.5" /> .GLB</button>
          <button onClick={handleExportOBJ} disabled={meshEntries.length === 0} className="hidden sm:flex items-center px-2 py-1 text-xs font-medium rounded bg-[#1e293b] hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-200">.OBJ</button>
          <button onClick={() => setShowAboutModal(true)} className="flex items-center px-2 py-1 text-xs rounded bg-[#1e293b] hover:bg-slate-700 border border-slate-700 text-cyan-400" title="About 3D-ROCK"><Info className="w-3.5 h-3.5" /></button>
        </div>
      </header>

      {/* MAIN 3-COLUMN WORKSPACE */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-0">
        {/* LEFT SIDEBAR */}
        <aside className="lg:col-span-3 bg-[#111827] border-r border-[#1e293b] flex flex-col overflow-hidden">
          <div className="grid grid-cols-3 border-b border-[#1e293b] bg-[#0b0f19] shrink-0">
            {[{ id: 'ai', label: 'AI 3D', icon: Zap }, { id: 'engines', label: 'Engines', icon: Cpu }, { id: 'outliner', label: `Mesh (${meshEntries.length})`, icon: Layers }].map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setLeftTab(id)} className={`py-2.5 text-[10.5px] font-semibold flex items-center justify-center gap-1 border-b-2 transition ${leftTab === id ? 'border-fuchsia-400 text-fuchsia-300 bg-[#111827]' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
                <Icon className="w-3.5 h-3.5" /><span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {leftTab === 'ai' && (
              <section className="space-y-3">
                <div className="p-2.5 rounded-md bg-[#0b0f19] border border-cyan-500/35 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold text-cyan-300 flex items-center gap-1"><Lock className="w-3 h-3 text-emerald-400" />{activeEngineMeta?.name}</span>
                    <button onClick={() => setLeftTab('engines')} className="text-[10px] text-fuchsia-300 hover:text-fuchsia-200 underline shrink-0">Switch</button>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-amber-400" />ETA: <strong className="text-slate-200">{formatEtaLabel(activeEngineMeta?.etaRange)}</strong></span>
                    <span className="font-mono text-emerald-400">{engineStatuses[activeEngineId]?.installed ? 'Vault Ready' : activeEngineMeta?.modeHint}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1 p-0.5 rounded-md bg-[#0b0f19] border border-[#1e293b]">
                  {[{ id: 'text', label: 'Text-to-3D (SDXL)' }, { id: 'image', label: 'Image / 6-View' }].map((m) => (
                    <button key={m.id} onClick={() => setAiMode(m.id)} className={`py-1.5 rounded text-[10.5px] font-semibold transition ${aiMode === m.id ? 'bg-gradient-to-r from-rose-600 to-fuchsia-600 text-white' : 'text-slate-400 hover:text-white'}`}>
                      {m.label}
                    </button>
                  ))}
                </div>

                {aiMode === 'text' ? (
                  <div className="space-y-2">
                    <label className="text-[10px] font-semibold uppercase text-slate-400 flex items-center justify-between">
                      <span>SDXL-Turbo Text Prompt</span>
                      <span className="text-cyan-400 font-mono">2-Stage VRAM Flush</span>
                    </label>
                    <textarea rows={4} value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="e.g., Futuristic matte crimson hypercar with carbon fiber diffuser and LED headlights..." className="w-full p-2.5 rounded bg-[#0b0f19] border border-[#1e293b] focus:border-fuchsia-500 text-xs text-slate-100 placeholder-slate-500 focus:outline-none resize-none" />
                    {conceptPreviewUrl && (
                      <div className="p-2 rounded bg-[#0b0f19] border border-cyan-500/40 space-y-1">
                        <span className="text-[10px] font-semibold text-cyan-300 block">Stage 1 Concept (SDXL-Turbo):</span>
                        <img src={conceptPreviewUrl} alt="SDXL-Turbo Concept" className="w-full h-36 object-contain rounded bg-white" />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {MULTI_VIEW_SLOTS.map((slot) => {
                      const img = aiViews[slot.id];
                      return (
                        <div key={slot.id} className="p-1.5 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-1">
                          <input ref={(el) => (slotInputsRef.current[slot.id] = el)} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUploadAiSlot(slot.id, f); e.target.value = ''; }} />
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-semibold text-slate-200">{slot.label}</span>
                            {img ? <button onClick={() => setAiViews((p) => ({ ...p, [slot.id]: null }))} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-3 h-3" /></button> : <span className="font-mono text-slate-500">{slot.hint}</span>}
                          </div>
                          <button onClick={() => slotInputsRef.current[slot.id]?.click()} className="w-full h-14 rounded bg-[#111827] border border-dashed border-slate-700 hover:border-fuchsia-500 flex items-center justify-center overflow-hidden">
                            {img ? <img src={img} alt={slot.label} className="w-full h-full object-contain bg-white" /> : <Upload className="w-3.5 h-3.5 text-slate-500" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="p-2.5 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9.5px] font-semibold uppercase text-slate-400 block mb-1">Timeout Guard</label>
                      <select value={timeoutSec} onChange={(e) => setTimeoutSec(Number(e.target.value))} className="w-full px-2 py-1 rounded bg-[#111827] border border-[#1e293b] text-[11px] text-amber-300 focus:outline-none">
                        {TIMEOUT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-[9.5px] font-semibold uppercase text-slate-400 block mb-1">Hardware Profile</label>
                      <select value={computeMode} onChange={(e) => setComputeMode(e.target.value)} className="w-full px-2 py-1 rounded bg-[#111827] border border-[#1e293b] text-[11px] text-cyan-300 focus:outline-none">
                        <option value="auto">Auto (Optimal)</option>
                        <option value="low_vram">Low-VRAM (RTX 3050)</option>
                        <option value="cpu_potato">CPU-Only (Low-End)</option>
                      </select>
                    </div>
                  </div>

                  {activeJob ? (
                    <div className="p-2.5 rounded bg-[#111827] border border-fuchsia-500/45 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-fuchsia-300 flex items-center gap-1.5"><Activity className="w-3.5 h-3.5 animate-pulse" />Stage {activeJob.stage}/4</span>
                        <span className="font-mono text-amber-300">{formatDuration(activeJob.elapsedSec)} / Max {formatDuration(timeoutSec)}</span>
                      </div>
                      <p className="text-[10.5px] text-slate-300 truncate">{activeJob.stageText}</p>
                      <div className="w-full h-2 rounded-full bg-[#0b0f19] overflow-hidden border border-[#1e293b]">
                        <div className="h-full bg-gradient-to-r from-blue-500 via-fuchsia-500 to-cyan-400 transition-all duration-300" style={{ width: `${Math.min(100, Math.max(5, activeJob.progress))}%` }} />
                      </div>
                      <button onClick={handleCancelJob} className="w-full py-1.5 rounded bg-rose-600/25 hover:bg-rose-600/40 border border-rose-500/50 text-[11px] font-bold text-rose-200 flex items-center justify-center gap-1.5">
                        <Square className="w-3 h-3 fill-current" /> Cancel &amp; Flush VRAM
                      </button>
                    </div>
                  ) : (
                    <button onClick={handleGenerateAi3D} className="w-full py-2.5 rounded bg-gradient-to-r from-blue-500 via-fuchsia-500 to-cyan-400 hover:from-blue-400 hover:to-cyan-300 text-xs font-extrabold text-slate-950 flex items-center justify-center gap-1.5 shadow-md shadow-fuchsia-500/20">
                      <Send className="w-3.5 h-3.5" /> Generate 3D .GLB ({formatEtaLabel(activeEngineMeta?.etaRange)})
                    </button>
                  )}
                </div>
              </section>
            )}

            {leftTab === 'engines' && (
              <section className="space-y-3">
                <div className="p-2.5 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-bold uppercase text-cyan-400 flex items-center gap-1"><Cpu className="w-3.5 h-3.5" /> Detected Hardware</span>
                    <button onClick={() => scanHardwareAndEngines(false)} disabled={isScanningHw} className="text-[10px] px-2 py-0.5 rounded bg-[#1e293b] hover:bg-slate-700 text-cyan-300 flex items-center gap-1">
                      <RefreshCw className={`w-2.5 h-2.5 ${isScanningHw ? 'animate-spin' : ''}`} /> Scan
                    </button>
                  </div>
                  <div className="space-y-1 text-[10.5px]">
                    <div className="flex justify-between gap-2"><span className="text-slate-400">GPU</span><span className="font-mono text-white truncate">{hardwareInfo.gpuName}</span></div>
                    <div className="flex justify-between gap-2"><span className="text-slate-400">VRAM / RAM</span><span className="font-mono text-emerald-300">{hardwareInfo.vramTotalGb > 0 ? `${hardwareInfo.vramTotalGb.toFixed(1)}GB VRAM` : 'CPU-Only'} • {hardwareInfo.ramTotalGb.toFixed(0)}GB RAM</span></div>
                    <div className="flex justify-between gap-2"><span className="text-slate-400">Private Vault</span><span className="font-mono text-cyan-300 truncate max-w-[155px]">{managerOnline ? '.rock_vault (Locked)' : 'Offline'}</span></div>
                  </div>
                  <div className="pt-1.5 border-t border-[#1e293b] space-y-1">
                    <label className="text-[9.5px] uppercase text-slate-400 block">Local Manager / Free Colab URL</label>
                    <div className="flex gap-1">
                      <input type="text" value={managerBaseUrl} onChange={(e) => setManagerBaseUrl(e.target.value)} className="flex-1 px-2 py-1 rounded bg-[#111827] border border-[#1e293b] text-[10.5px] font-mono text-cyan-200 focus:outline-none" />
                      <button onClick={() => scanHardwareAndEngines(false)} className="px-2 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-[10px] font-bold text-slate-950">Connect</button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {evaluatedEngines.map((eng) => {
                    const st = engineStatuses[eng.id] || {};
                    const isAct = activeEngineId === eng.id;
                    return (
                      <div key={eng.id} className={`p-2.5 rounded-md border space-y-2 ${isAct ? 'bg-cyan-950/20 border-cyan-500/60' : 'bg-[#0b0f19] border-[#1e293b]'}`}>
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{eng.name}</div>
                            <div className="text-[9.5px] text-slate-400 font-mono">{eng.license} • ~{eng.diskGb}GB • {formatEtaLabel(eng.etaRange)}</div>
                          </div>
                          <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold shrink-0 ${badgeClass(eng.tone)}`}>{eng.badge}</span>
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug">{eng.reason}</p>
                        {st.installing && (
                          <div className="space-y-1">
                            <div className="flex justify-between text-[9.5px] font-mono text-cyan-300"><span className="truncate">{st.log || 'Installing...'}</span><span>{Math.round(st.progress || 0)}%</span></div>
                            <div className="w-full h-1.5 rounded bg-[#111827] overflow-hidden"><div className="h-full bg-cyan-400" style={{ width: `${Math.min(100, st.progress || 5)}%` }} /></div>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5">
                          {st.installed ? (
                            <>
                              <button onClick={() => handleActivateEngine(eng.id)} className={`flex-1 py-1 rounded text-[10.5px] font-bold flex items-center justify-center gap-1 ${isAct ? 'bg-emerald-500 text-slate-950' : 'bg-[#1e293b] text-emerald-300'}`}>
                                <CheckCircle2 className="w-3 h-3" /> {isAct ? 'Active in Vault' : 'Activate'}
                              </button>
                              <button onClick={() => handleUninstallEngine(eng.id)} className="p-1.5 rounded bg-[#111827] border border-[#1e293b] text-slate-400 hover:text-rose-300" title="Remove from Vault"><Trash2 className="w-3 h-3" /></button>
                            </>
                          ) : (
                            <button onClick={() => handleInstallEngine(eng.id)} disabled={st.installing} className={`flex-1 py-1.5 rounded text-[10.5px] font-bold flex items-center justify-center gap-1 ${eng.canRun ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950' : 'bg-[#1e293b] text-slate-300'}`}>
                              <Download className="w-3 h-3" /> {st.installing ? 'Installing...' : 'Install to Vault'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {leftTab === 'outliner' && (
              <>
                <div className="p-2.5 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-cyan-400">Active 3D Asset</span>
                    {meshEntries.length > 0 && <button onClick={handleClearScene} className="text-[10px] text-rose-400 underline">Clear Stage</button>}
                  </div>
                  <p className="text-xs font-semibold text-white truncate">{sourceLabel}</p>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-[#1e293b]">
                    <span>{sceneStats.meshes} meshes</span><span>{sceneStats.materials} mats</span><span className="text-emerald-400">{sceneStats.tris.toLocaleString()} tris</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0b0f19] border border-[#1e293b]">
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <input type="text" value={outlinerQuery} onChange={(e) => setOutlinerQuery(e.target.value)} placeholder="Filter mesh or material..." className="w-full bg-transparent text-xs text-slate-100 focus:outline-none" />
                </div>
                {filteredEntries.length === 0 ? (
                  <div className="p-4 rounded-md bg-[#0b0f19] border border-dashed border-[#1e293b] text-center text-[11px] text-slate-500">Stage is empty. Load a .GLB or generate via AI 3D.</div>
                ) : (
                  <div className="space-y-1">
                    {filteredEntries.map((entry) => (
                      <div key={entry.uuid} className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded border text-xs ${entry.uuid === selectedUuid ? 'bg-cyan-500/15 border-cyan-500/60 text-white' : 'bg-[#0b0f19] border-[#1e293b] text-slate-300'}`}>
                        <button onClick={() => { setSelectedUuid(entry.uuid); setSelectedMatState(entry.matSnap); }} className="flex-1 text-left min-w-0">
                          <div className="font-medium truncate">{entry.name}</div>
                          <div className="text-[10px] text-slate-400 truncate font-mono">{entry.materialName} • {entry.tris.toLocaleString()}t</div>
                        </button>
                        <span className="w-3 h-3 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: entry.matSnap?.color || '#94a3b8' }} />
                        <button onClick={() => { const m = meshMapRef.current.get(entry.uuid); if (m) { m.visible = !m.visible; setMeshEntries((p) => p.map((x) => (x.uuid === entry.uuid ? { ...x, visible: m.visible } : x))); } }} className="text-slate-400 hover:text-cyan-300 p-0.5">
                          {entry.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-rose-400" />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>

        {/* CENTER VIEWPORT */}
        <main
          onDragOver={(e) => { e.preventDefault(); setIsDraggingGlb(true); }}
          onDragLeave={() => setIsDraggingGlb(false)}
          onDrop={(e) => { e.preventDefault(); setIsDraggingGlb(false); const f = e.dataTransfer.files?.[0]; if (f && /\.(glb|gltf)$/i.test(f.name)) handleLoadGlbFile(f); }}
          className="lg:col-span-6 relative flex flex-col bg-[#0b0f19] min-h-[340px]"
        >
          {isDraggingGlb && (
            <div className="absolute inset-0 z-30 bg-fuchsia-950/80 backdrop-blur-sm border-2 border-dashed border-fuchsia-400 flex items-center justify-center pointer-events-none">
              <div className="text-center space-y-2"><FileUp className="w-10 h-10 text-fuchsia-300 mx-auto" /><p className="text-base font-bold text-white">Drop .GLB / .GLTF into 3D-ROCK</p></div>
            </div>
          )}

          {meshEntries.length === 0 && !isLoadingGlb && !isDraggingGlb && (
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none p-4">
              <div className="pointer-events-auto max-w-md w-full p-5 rounded-xl bg-[#111827]/92 backdrop-blur-md border border-fuchsia-500/30 text-center space-y-3 shadow-2xl">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500/20 via-fuchsia-500/20 to-cyan-500/20 border border-fuchsia-500/40 flex items-center justify-center mx-auto">
                  <Sparkles className="w-5 h-5 text-fuchsia-400" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-extrabold text-white">3D-ROCK v2.0 — AI &amp; PBR Studio</h2>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    100% MIT • Features <strong>SDXL-Turbo Text-to-3D</strong>, <strong>6-Angle Multi-View</strong>, <strong>Hardware Auto-Detect</strong> &amp; isolated <strong>Private Vault</strong>.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => glbInputRef.current?.click()} className="py-2 px-3 rounded-lg bg-gradient-to-r from-rose-600 to-fuchsia-600 hover:from-rose-500 hover:to-fuchsia-500 text-xs font-bold text-white flex items-center justify-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" /> Load .GLB
                  </button>
                  <button onClick={() => setShowEngineModal(true)} className="py-2 px-3 rounded-lg bg-[#1e293b] hover:bg-slate-700 border border-cyan-500/40 text-xs font-bold text-cyan-300 flex items-center justify-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5" /> AI Engines
                  </button>
                </div>
                <div className="pt-2 border-t border-[#1e293b] text-[10.5px] text-slate-400">
                  Developer &amp; System Architect by <span className="font-bold text-rose-400">Rory Prayana</span> and powered by{' '}
                  <span className="font-extrabold gemini-neon-text">Gemini Neon</span>
                </div>
              </div>
            </div>
          )}

          <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
            <div className="px-2.5 py-1 rounded bg-[#111827]/90 border border-[#1e293b] text-[11px] text-slate-300 pointer-events-auto flex items-center gap-2">
              <Box className="w-3.5 h-3.5 text-fuchsia-400" />
              <span className="truncate max-w-[230px]">{meshEntries.length > 0 ? sourceLabel : '3D-ROCK Blank Stage'}</span>
            </div>
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button onClick={() => setAutoRotate((r) => !r)} className={`px-2 py-1 rounded text-[11px] font-medium border ${autoRotate ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' : 'bg-[#111827]/90 border-[#1e293b] text-slate-400'}`}>Spin</button>
              <button onClick={() => setShowGrid((g) => !g)} className="px-2 py-1 rounded bg-[#111827]/90 border border-[#1e293b] text-slate-300"><Grid3x3 className="w-3.5 h-3.5" /></button>
              <button onClick={resetCamera} className="px-2 py-1 rounded bg-[#111827]/90 border border-[#1e293b] text-slate-300"><RotateCcw className="w-3.5 h-3.5" /></button>
            </div>
          </div>

          <div ref={mountRef} className="flex-1 w-full h-full min-h-[280px]" />

          <div className="px-3 py-1.5 bg-[#111827] border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <span className="text-slate-300 truncate flex-1">{statusLog}</span>
            <span className="hidden sm:inline text-slate-400">
              Architect: <strong className="text-rose-400">Rory Prayana</strong> • Powered by{' '}
              <span className="font-extrabold gemini-neon-text">Gemini Neon</span>
            </span>
            <span className="font-mono text-cyan-400 shrink-0">{sceneStats.tris.toLocaleString()} tris</span>
          </div>
        </main>

        {/* RIGHT SIDEBAR */}
        <aside className="lg:col-span-3 bg-[#111827] border-l border-[#1e293b] flex flex-col overflow-hidden">
          <div className="grid grid-cols-3 border-b border-[#1e293b] bg-[#0b0f19] shrink-0">
            {[{ id: 'pbr', label: 'PBR Mat', icon: Palette }, { id: 'transform', label: 'Transform', icon: Maximize2 }, { id: 'studio', label: 'HDRI', icon: Sun }].map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setRightTab(id)} className={`py-2.5 text-[11px] font-semibold flex items-center justify-center gap-1 border-b-2 transition ${rightTab === id ? 'border-cyan-400 text-cyan-300 bg-[#111827]' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
                <Icon className="w-3.5 h-3.5" /><span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {rightTab === 'pbr' && (
              selectedEntry && selectedMatState ? (
                <>
                  <section className="p-3 rounded-md bg-[#0b0f19] border border-cyan-500/40 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase text-cyan-400 block">Selected Mesh</span>
                        <span className="text-xs font-bold text-white truncate block">{selectedEntry.name}</span>
                      </div>
                      <input type="color" value={selectedMatState.color} onChange={(e) => updateSelectedMaterial({ color: e.target.value })} className="w-7 h-7 bg-transparent border-0 cursor-pointer" />
                    </div>
                    <div className="flex justify-between gap-1 pt-1">
                      {QUICK_COLORS.map((hex) => <button key={hex} onClick={() => updateSelectedMaterial({ color: hex })} className="w-5 h-5 rounded-full border border-white/30" style={{ backgroundColor: hex }} />)}
                    </div>
                    <label className="flex items-center gap-1.5 text-[10.5px] text-slate-300 cursor-pointer pt-1 border-t border-[#1e293b]">
                      <input type="checkbox" checked={applyToSharedMat} onChange={(e) => setApplyToSharedMat(e.target.checked)} className="accent-cyan-400" />
                      <span>Apply to all meshes sharing material</span>
                    </label>
                  </section>

                  <section className="p-3 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-2">
                    <span className="text-[10.5px] font-bold uppercase text-slate-400">PBR Material Presets</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PBR_MATERIAL_PRESETS.map((p) => (
                        <button key={p.id} onClick={() => updateSelectedMaterial(p.patch)} className="flex items-center gap-2 px-2 py-1.5 rounded bg-[#111827] hover:border-cyan-500/60 border border-[#1e293b] text-left">
                          <span className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: p.swatch }} />
                          <span className="text-[10.5px] text-slate-200 truncate">{p.name}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="p-3 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-2">
                    <span className="text-[10.5px] font-bold uppercase text-slate-400 flex items-center gap-1"><Sliders className="w-3 h-3 text-cyan-400" /> Physical PBR Controls</span>
                    {[{ k: 'metalness', label: 'Metalness', min: 0, max: 1, step: 0.02 }, { k: 'roughness', label: 'Roughness', min: 0.02, max: 1, step: 0.02 }, { k: 'clearcoat', label: 'Clearcoat', min: 0, max: 1, step: 0.05 }, { k: 'transmission', label: 'Transmission (Glass)', min: 0, max: 1, step: 0.04 }, { k: 'iridescence', label: 'Iridescence', min: 0, max: 1, step: 0.05 }, { k: 'sheen', label: 'Sheen (Suede)', min: 0, max: 1, step: 0.05 }, { k: 'emissiveIntensity', label: 'LED Glow', min: 0, max: 4, step: 0.1 }, { k: 'opacity', label: 'Opacity', min: 0.1, max: 1, step: 0.02 }].map((s) => (
                      <div key={s.k} className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px] text-slate-300"><span>{s.label}</span><span className="font-mono text-cyan-400">{(selectedMatState[s.k] ?? 0).toFixed(2)}</span></div>
                        <input type="range" min={s.min} max={s.max} step={s.step} value={selectedMatState[s.k] ?? 0} onChange={(e) => updateSelectedMaterial({ [s.k]: parseFloat(e.target.value) })} className="w-full accent-cyan-400" />
                      </div>
                    ))}
                    <div className="pt-2 border-t border-[#1e293b] grid grid-cols-3 gap-1">
                      {[{ id: 'none', label: 'Smooth' }, { id: 'flakes', label: 'Flakes' }, { id: 'carbon', label: 'Carbon' }].map((nm) => (
                        <button key={nm.id} onClick={() => updateSelectedMaterial({ normalStyle: nm.id })} className="py-1 rounded bg-[#111827] hover:border-cyan-500/60 border border-[#1e293b] text-[10px] text-slate-200">{nm.label}</button>
                      ))}
                    </div>
                  </section>
                </>
              ) : (
                <div className="p-3 rounded-md bg-[#0b0f19] border border-dashed border-[#1e293b] text-xs text-slate-400">Load a .GLB or generate a 3D model via AI 3D Studio to edit PBR materials per node.</div>
              )
            )}

            {rightTab === 'transform' && (
              <>
                <section className="p-3 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-3">
                  <span className="text-[11px] font-bold uppercase text-cyan-400">Scene Transform</span>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300"><span>Uniform Scale</span><span className="font-mono text-cyan-400">{modelScale.toFixed(2)}×</span></div>
                    <input type="range" min="0.25" max="3.0" step="0.05" value={modelScale} onChange={(e) => setModelScale(parseFloat(e.target.value))} className="w-full accent-cyan-400" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300"><span>Yaw Rotation (Y)</span><span className="font-mono text-fuchsia-400">{modelRotY}°</span></div>
                    <input type="range" min="-180" max="180" step="5" value={modelRotY} onChange={(e) => setModelRotY(parseInt(e.target.value, 10))} className="w-full accent-fuchsia-400" />
                  </div>
                  <button onClick={() => { setModelScale(1.0); setModelRotY(0); }} className="w-full py-1.5 rounded bg-[#1e293b] text-[11px] font-semibold text-slate-200">Reset Transform</button>
                </section>
                <section className="p-3 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-1.5 text-[11px]">
                  <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1">Geometry Diagnostics</span>
                  {[['Meshes', sceneStats.meshes.toLocaleString()], ['Materials', sceneStats.materials.toLocaleString()], ['Triangles', sceneStats.tris.toLocaleString()], ['Vertices', sceneStats.verts.toLocaleString()], ['Dimensions', `${(bboxDims.x * modelScale).toFixed(2)}×${(bboxDims.y * modelScale).toFixed(2)}×${(bboxDims.z * modelScale).toFixed(2)}m`]].map(([k, v]) => (
                    <div key={k} className="flex justify-between px-2 py-1 rounded bg-[#111827] border border-[#1e293b]"><span className="text-slate-400">{k}</span><span className="font-mono text-cyan-300">{v}</span></div>
                  ))}
                </section>
              </>
            )}

            {rightTab === 'studio' && (
              <>
                <section className="p-3 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-2">
                  <span className="text-[11px] font-bold uppercase text-cyan-400">360° Studio HDRI</span>
                  {STUDIO_HDRI_PRESETS.map((p) => (
                    <button key={p.id} onClick={() => setEnvPreset(p.id)} className={`w-full text-left px-2.5 py-2 rounded text-xs border flex items-center justify-between ${envPreset === p.id ? 'bg-cyan-500/15 border-cyan-500/60 text-white font-semibold' : 'bg-[#111827] border-[#1e293b] text-slate-300'}`}>
                      <span>{p.name}</span><span className="w-4 h-4 rounded border border-white/20" style={{ backgroundColor: p.bg }} />
                    </button>
                  ))}
                </section>
                <section className="p-3 rounded-md bg-[#0b0f19] border border-[#1e293b] space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300"><span>ACES Exposure</span><span className="font-mono text-cyan-400">{exposure.toFixed(2)}</span></div>
                    <input type="range" min="0.5" max="2.2" step="0.05" value={exposure} onChange={(e) => setExposure(parseFloat(e.target.value))} className="w-full accent-cyan-400" />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-300"><span>UnrealBloom</span><span className="font-mono text-fuchsia-400">{bloomStrength.toFixed(2)}</span></div>
                    <input type="range" min="0" max="1.5" step="0.05" value={bloomStrength} onChange={(e) => setBloomStrength(parseFloat(e.target.value))} className="w-full accent-fuchsia-400" />
                  </div>
                  <label className="flex items-center justify-between text-[11px] text-slate-300 cursor-pointer pt-1 border-t border-[#1e293b]">
                    <span>Reflective Floor</span>
                    <input type="checkbox" checked={showFloor} onChange={(e) => setShowFloor(e.target.checked)} className="accent-cyan-400" />
                  </label>
                </section>
              </>
            )}
          </div>
        </aside>
      </div>

      {/* ENGINE & HARDWARE MODAL */}
      {showEngineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl rounded-xl bg-[#111827] border border-[#1e293b] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between px-4 py-3 bg-[#0b0f19] border-b border-[#1e293b]">
              <div className="flex items-center gap-2"><Cpu className="w-4 h-4 text-cyan-400" /><h2 className="text-sm font-bold text-white">3D-ROCK v2.0 Hardware Auto-Detect &amp; Private Vault</h2></div>
              <button onClick={() => setShowEngineModal(false)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-lg bg-[#0b0f19] border border-[#1e293b]">
                  <span className="text-[10px] uppercase font-bold text-slate-400">GPU &amp; VRAM</span>
                  <div className="text-xs font-bold text-white truncate mt-1">{hardwareInfo.gpuName}</div>
                  <div className="text-[11px] font-mono text-emerald-400">{hardwareInfo.vramTotalGb > 0 ? `${hardwareInfo.vramTotalGb.toFixed(1)}GB VRAM` : 'CPU-Only Mode'}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0b0f19] border border-[#1e293b]">
                  <span className="text-[10px] uppercase font-bold text-slate-400">RAM &amp; Disk</span>
                  <div className="text-xs font-bold text-white mt-1">{hardwareInfo.ramTotalGb.toFixed(0)}GB RAM • {hardwareInfo.cpuCores} Threads</div>
                  <div className="text-[11px] font-mono text-cyan-300">{hardwareInfo.diskFreeGb !== null ? `Free SSD: ${hardwareInfo.diskFreeGb.toFixed(1)}GB` : 'Run rock_manager.py'}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#0b0f19] border border-emerald-500/35">
                  <span className="text-[10px] uppercase font-bold text-emerald-400">App-Exclusive Vault</span>
                  <div className="text-xs font-bold text-white mt-1">{managerOnline ? 'Isolated & Connected' : 'Manager Offline'}</div>
                  <div className="text-[10.5px] font-mono text-slate-400 truncate">{vaultPath}</div>
                </div>
              </div>

              {!managerOnline && (
                <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>Run <code className="text-white">python rock_manager.py</code> (or <code className="text-cyan-300">start_windows.bat</code>) on your machine, then click <strong>Re-Scan</strong>—or paste a Free Google Colab T4 Tunnel URL in the Engines tab.</div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {evaluatedEngines.map((eng) => {
                  const st = engineStatuses[eng.id] || {};
                  const isAct = activeEngineId === eng.id;
                  return (
                    <div key={eng.id} className={`p-3 rounded-lg border flex flex-col justify-between gap-2.5 ${isAct ? 'bg-cyan-950/20 border-cyan-500/60' : 'bg-[#0b0f19] border-[#1e293b]'}`}>
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div><h3 className="text-xs font-bold text-white">{eng.name}</h3><p className="text-[10px] font-mono text-slate-400">{eng.vendor} • {eng.license} • ~{eng.diskGb}GB</p></div>
                          <span className={`px-2 py-0.5 rounded border text-[9.5px] font-bold shrink-0 ${badgeClass(eng.tone)}`}>{eng.badge}</span>
                        </div>
                        <p className="text-[11px] text-slate-300">{eng.reason}</p>
                        <div className="flex justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-[#1e293b]"><span>{eng.pbrLevel}</span><span className="text-amber-300">ETA {formatEtaLabel(eng.etaRange)}</span></div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {st.installed ? (
                          <>
                            <button onClick={() => handleActivateEngine(eng.id)} className={`flex-1 py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1.5 ${isAct ? 'bg-emerald-500 text-slate-950' : 'bg-[#1e293b] text-emerald-300'}`}>
                              <Play className="w-3.5 h-3.5" /> {isAct ? 'Active Engine' : 'Use Engine'}
                            </button>
                            <button onClick={() => handleUninstallEngine(eng.id)} className="px-2.5 py-1.5 rounded bg-[#111827] border border-[#1e293b] text-slate-400 hover:text-rose-300"><Trash2 className="w-3.5 h-3.5" /></button>
                          </>
                        ) : (
                          <button onClick={() => handleInstallEngine(eng.id)} disabled={st.installing} className={`flex-1 py-1.5 rounded text-xs font-bold flex items-center justify-center gap-1.5 ${eng.canRun ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950' : 'bg-[#1e293b] text-slate-300'}`}>
                            <Download className="w-3.5 h-3.5" /> {st.installing ? 'Installing...' : 'Download & Install to Vault'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#0b0f19] border-t border-[#1e293b] flex items-center justify-between">
              <button onClick={() => scanHardwareAndEngines(false)} className="px-3 py-1.5 rounded bg-[#1e293b] text-xs font-semibold text-cyan-300 flex items-center gap-1.5"><RefreshCw className={`w-3.5 h-3.5 ${isScanningHw ? 'animate-spin' : ''}`} /> Re-Scan Hardware</button>
              <button onClick={() => setShowEngineModal(false)} className="px-4 py-1.5 rounded bg-cyan-500 text-xs font-bold text-slate-950">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ABOUT MODAL WITH GEMINI NEON SIGNATURE CREDIT */}
      {showAboutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl bg-[#111827] border border-fuchsia-500/35 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-[#0b0f19] border-b border-[#1e293b]">
              <div className="flex items-center gap-2"><Box className="w-4 h-4 text-fuchsia-400" /><h2 className="text-sm font-bold text-white">About 3D-ROCK Studio v2.0</h2></div>
              <button onClick={() => setShowAboutModal(false)} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-4 space-y-3.5 text-xs text-slate-300 leading-relaxed">
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/35 text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span><strong>100% Independent &amp; MIT Licensed</strong> — Private Vault isolated AI models, zero GPL dependencies.</span>
              </div>
              <p>
                <strong>3D-ROCK v2.0</strong> combines 2-stage <strong>SDXL-Turbo Text-to-3D</strong>, 6-angle Multi-View reconstruction, automatic hardware detection, and a real-time WebGL PBR showroom.
              </p>
              <div className="p-3 rounded-lg bg-[#0b0f19] border border-fuchsia-500/30 text-center space-y-1">
                <div className="text-[11px] text-slate-400">Developer &amp; System Architect by</div>
                <div className="text-sm font-extrabold text-rose-400 tracking-wide">Rory Prayana</div>
                <div className="text-[11px] text-slate-400">
                  and powered by{' '}
                  <span className="text-sm font-extrabold tracking-wide gemini-neon-text">Gemini Neon</span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <a href="https://instagram.com/roryrockinland" target="_blank" rel="noreferrer" className="flex items-center justify-between px-3 py-2 rounded-md bg-[#0b0f19] border border-[#1e293b] hover:border-pink-500/60">
                  <span className="text-slate-200 font-medium">Instagram</span>
                  <span className="text-pink-400 font-mono flex items-center gap-1">@roryrockinland <ExternalLink className="w-3 h-3" /></span>
                </a>
                <a href="mailto:roryjnr181@gmail.com" className="flex items-center justify-between px-3 py-2 rounded-md bg-[#0b0f19] border border-[#1e293b] hover:border-rose-500/60">
                  <span className="text-slate-200 font-medium flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-rose-400" /> Email</span>
                  <span className="text-rose-300 font-mono flex items-center gap-1">roryjnr181@gmail.com <ExternalLink className="w-3 h-3" /></span>
                </a>
              </div>
            </div>
            <div className="px-4 py-2.5 bg-[#0b0f19] border-t border-[#1e293b] flex justify-end">
              <button onClick={() => setShowAboutModal(false)} className="px-4 py-1.5 rounded bg-cyan-500 text-xs font-bold text-slate-950">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
