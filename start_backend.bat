@echo off
echo ========================================
echo   KRISHI 2.0 - Backend Services Launcher
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if Python is installed
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Python is not installed!
    echo Please install Python from https://www.python.org/
    pause
    exit /b 1
)

echo [INFO] Starting all backend services...
echo.

REM Start Unified Backend (Port 4000)
echo [1/2] Starting Unified Backend on port 4000...
start "Unified Backend" cmd /k "cd unified-backend && npm install && npm start"
timeout /t 5 /nobreak >nul

REM Start ML Engine (Port 5000)
echo [2/2] Starting ML Engine on port 5000...
start "ML Engine" cmd /k "cd backend\ml-engine && pip install -r requirements.txt && python app.py"
timeout /t 5 /nobreak >nul

echo.
echo ========================================
echo   All Backend Services Started!
echo ========================================
echo.
echo Services Running:
echo   - Unified Backend: http://localhost:4000
echo   - ML Engine:       http://localhost:5000
echo.
echo Health Checks:
echo   - Backend: http://localhost:4000/health
echo   - ML:      http://localhost:5000/health
echo.
echo Press any key to stop all services...
pause >nul

REM Kill all services
taskkill /FI "WindowTitle eq Unified Backend*" /T /F >nul 2>nul
taskkill /FI "WindowTitle eq ML Engine*" /T /F >nul 2>nul

echo All services stopped.
pause
