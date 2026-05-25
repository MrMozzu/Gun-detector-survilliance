@echo off
title AegisSurv AI | College Surveillance & Weapon Detection Launcher
color 0B

echo =====================================================================
echo                 AEGISSURV AI SURVEILLANCE LAUNCHER
echo          College Weapon Detection System (YOLOv8 + FastAPI)
echo =====================================================================
echo.

:: Check if virtual environment directory exists
if not exist ".venv" (
    echo [ERROR] Virtual environment (.venv) was not found in this folder.
    echo Please make sure you are running this from the project root folder.
    pause
    exit /b 1
)

:: Activate the virtual environment
echo [*] Activating Python virtual environment (.venv)...
call .venv\Scripts\activate.bat
if %errorlevel% neq 0 (
    echo [ERROR] Failed to activate virtual environment.
    pause
    exit /b 1
)
echo [+] Virtual environment active!
echo.

:: Automatically open the web browser to the dashboard URL
echo [*] Launching AegisSurv Dashboard in your default browser...
start http://127.0.0.1:8000
echo.

:: Start the Python FastAPI backend
echo [*] Starting AegisSurv AI Computer Vision Core...
echo [*] (If this is the first run, the system will download the YOLOv8 weights ~6MB)
echo =====================================================================
echo.
python main.py

if %errorlevel% neq 0 (
    echo.
    echo [WARNING] FastAPI Server stopped or exited with an error.
    pause
)
