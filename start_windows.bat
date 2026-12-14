@echo off
title 3D-ROCK v2.0 — Open-Source AI 3D & PBR Studio (MIT)
cd /d "%~dp0"
echo ====================================================================
echo  3D-ROCK v2.0 — Open-Source AI 3D Generator ^& PBR Showroom Studio
echo  Developer ^& System Architect by Rory Prayana
echo  Powered by Gemini Neon • 100%% MIT License
echo ====================================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js v18+ not found. Download at: https://nodejs.org/
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/3] Installing frontend dependencies (React + Three.js + Vite)...
    call npm install
)

where python >nul 2>nul
if errorlevel 1 (
    echo [WARN] Python 3.10+ not found. Starting PBR Showroom in browser-only mode...
    echo        Install Python at https://www.python.org/downloads/ to enable local AI engines.
) else (
    echo [2/3] Starting 3D-ROCK Local AI Vault Manager on http://127.0.0.1:8000 ...
    start "3D-ROCK AI Vault Manager" cmd /k "python rock_manager.py"
)

echo [3/3] Starting 3D-ROCK Web Studio on http://localhost:5173 ...
start "" "http://localhost:5173"
call npm run dev
