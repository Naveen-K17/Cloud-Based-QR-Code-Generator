@echo off
title CloudQR Launcher
setlocal

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"

echo Starting Cloud-Based QR Code Generator...
echo.

netstat -ano | findstr ":8000 " | findstr "LISTENING" >nul
if errorlevel 1 (
    echo [1/2] Starting FastAPI Backend on http://localhost:8000 ...
    start "CloudQR Backend (Port 8000)" /D "%BACKEND%" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"
) else (
    echo [1/2] FastAPI Backend is already running on port 8000.
)

netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul
if errorlevel 1 (
    echo [2/2] Starting React Frontend on http://localhost:5173 ...
    start "CloudQR Frontend (Port 5173)" /D "%FRONTEND%" cmd /k "npm run dev"
) else (
    echo [2/2] React Frontend is already running on port 5173.
)

timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo Both servers are running! Keep the Backend and Frontend windows open while using CloudQR.
echo Press any key to close this launcher window...
pause >nul
