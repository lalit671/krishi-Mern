@echo off
echo ========================================
echo   KRISHI 2.0 - Frontend Services Launcher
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

echo [INFO] Starting all frontend services...
echo.

REM Start Farmer Portal (Port 3001)
echo [1/2] Starting Farmer Portal on port 3001...
start "Farmer Portal" cmd /k "cd farmapp && npm install && npm run dev"
timeout /t 3 /nobreak >nul

REM Start Merchant Portal (Port 3002)
echo [2/2] Starting Merchant Portal on port 3002...
start "Merchant Portal" cmd /k "cd merchant_app && npm install && npm run dev"
timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo   All Frontend Services Started!
echo ========================================
echo.
echo Services Running:
echo   - Farmer Portal:   http://localhost:3001
echo   - Merchant Portal: http://localhost:3002
echo.
echo Press any key to stop all services...
pause >nul

REM Kill all services
taskkill /FI "WindowTitle eq Farmer Portal*" /T /F >nul 2>nul
taskkill /FI "WindowTitle eq Merchant Portal*" /T /F >nul 2>nul

echo All services stopped.
pause
