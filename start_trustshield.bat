@echo off
REM ==============================================================================
REM TrustShield - Master System Startup Script (Windows 11)
REM Launches:
REM   1. Python FastAPI ML Inference Microservice (Port 8000)
REM   2. Node.js Express API Gateway (Port 5000)
REM   3. React Vite Web Dashboard (Port 3000)
REM ==============================================================================

echo ==============================================================================
echo [TrustShield] Starting All Three Tiers of TrustShield Engine...
echo ==============================================================================

echo [*] Starting Tier 3: Python FastAPI ML Microservice on port 8000...
start "TrustShield ML Engine (Port 8000)" cmd /k "python -m uvicorn ml_service.app:app --host 127.0.0.1 --port 8000"

timeout /t 3 /nobreak >nul

echo [*] Starting Tier 2: Express API Gateway on port 5000...
start "TrustShield API Gateway (Port 5000)" cmd /k "cd backend && node server.js"

timeout /t 2 /nobreak >nul

echo [*] Starting Tier 1: React + Vite Web Dashboard on port 3000...
start "TrustShield Web Dashboard (Port 3000)" cmd /k "npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo ==============================================================================
echo [OK] All services launched!
echo      Opening TrustShield Dashboard at http://localhost:3000 ...
echo ==============================================================================

start http://localhost:3000
