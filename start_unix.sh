#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "===================================================================="
echo " 3D-ROCK v2.0 — Open-Source AI 3D Generator & PBR Showroom Studio"
echo " Developer & System Architect by Rory Prayana | Powered by Gemini Neon"
echo " 100% MIT License • Isolated Private Vault (.rock_vault)"
echo "===================================================================="

if ! command -v node >/dev/null 2>&1; then
  echo "[ERROR] Node.js v18+ not found. Download at: https://nodejs.org/"
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "[1/3] Installing frontend dependencies..."
  npm install
fi

MGR_PID=""
if command -v python3 >/dev/null 2>&1; then
  echo "[2/3] Starting 3D-ROCK Local AI Vault Manager on http://127.0.0.1:8000 ..."
  python3 rock_manager.py &
  MGR_PID=$!
else
  echo "[WARN] Python 3.10+ not found. Running PBR Showroom in browser-only mode..."
fi

cleanup() {
  if [ -n "$MGR_PID" ]; then
    kill "$MGR_PID" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

echo "[3/3] Starting 3D-ROCK Web Studio on http://localhost:5173 ..."
npm run dev
