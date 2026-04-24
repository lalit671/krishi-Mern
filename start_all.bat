@echo off
echo ========================================
echo   KRISHI 2.0 - Complete System Launcher
echo ========================================
echo.
echo This will start ALL services:
echo   - 7 Backend Services (Node.js + Python)
echo   - 2 Frontend Services (Next.js)
echo.
echo Press any key to continue or Ctrl+C to cancel...
pause >nul

echo.
echo [STEP 1/2] Starting Backend Services...
echo.
start "Backend Services" cmd /k "start_backend.bat"

echo Waiting for backend to initialize...
timeout /t 10 /nobreak >nul

echo.
echo [STEP 2/2] Starting Frontend Services...
echo.
start "Frontend Services" cmd /k "start_frontend.bat"

echo.
echo ========================================
echo   KRISHI 2.0 System Started!
echo ========================================
echo.
echo Backend Services:
echo   - API Gateway:              http://localhost:4000
echo   - Farm Profile Service:     http://localhost:4001
echo   - AI Orchestrator:          http://localhost:4005
echo   - Marketplace Service:      http://localhost:4006
echo   - Gov Scheme Service:       http://localhost:4007
echo   - Field Intelligence:       http://localhost:4008
echo   - ML Inference Engine:      http://localhost:5000
echo.
echo Frontend Services:
echo   - Farmer Portal:            http://localhost:3001
echo   - Merchant Portal:          http://localhost:3002
echo.
echo ========================================
echo.
echo To stop all services, close the Backend and Frontend windows.
echo.
pause
