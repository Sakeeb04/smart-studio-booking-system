@echo off
setlocal enabledelayedexpansion

REM ============================================================
REM Smart Studio Booking System - Custom Port Launcher
REM Usage:
REM   start-app.bat                      (uses default 8081 / 5175)
REM   start-app.bat <backend> <frontend> (e.g. start-app.bat 8085 3005)
REM ============================================================

set "BACKEND_PORT=8081"
set "FRONTEND_PORT=5175"

if not "%~1"=="" set "BACKEND_PORT=%~1"
if not "%~2"=="" set "FRONTEND_PORT=%~2"

set "ROOT_DIR=%~dp0"
set "BACKEND_DIR=%ROOT_DIR%backend-api"
set "FRONTEND_DIR=%ROOT_DIR%frontend-web"

echo ============================================================
echo   Smart Studio Booking System - Starting Services
echo   Backend  Port : %BACKEND_PORT%
echo   Frontend Port : %FRONTEND_PORT%
echo ============================================================
echo.

if not exist "%BACKEND_DIR%\.env" (
    echo [WARNING] backend-api\.env not found!
    echo           Please copy backend-api\.env.example to backend-api\.env
    echo           and configure your PostgreSQL DATABASE_URL.
    echo.
)

REM Detect Python executable (prefer local venv if available)
set "PYTHON_CMD=python"
if exist "%BACKEND_DIR%\.venv\Scripts\python.exe" (
    set "PYTHON_CMD=%BACKEND_DIR%\.venv\Scripts\python.exe"
) else if exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
    set "PYTHON_CMD=%BACKEND_DIR%\venv\Scripts\python.exe"
) else if exist "%ROOT_DIR%\.venv\Scripts\python.exe" (
    set "PYTHON_CMD=%ROOT_DIR%\.venv\Scripts\python.exe"
)

echo [1/2] Starting FastAPI Backend on http://127.0.0.1:%BACKEND_PORT% ...
start "Smart Studio Backend (Port %BACKEND_PORT%)" /D "%BACKEND_DIR%" cmd /k ""%PYTHON_CMD%" -m uvicorn app.main:app --reload --host 127.0.0.1 --port %BACKEND_PORT%"

echo [2/2] Starting Vite Frontend on http://localhost:%FRONTEND_PORT% ...
start "Smart Studio Frontend (Port %FRONTEND_PORT%)" /D "%FRONTEND_DIR%" cmd /k "set VITE_API_URL=http://127.0.0.1:%BACKEND_PORT%/api && npm run dev -- --port %FRONTEND_PORT% --strictPort"

echo.
echo ============================================================
echo   Services launched in separate windows:
echo   - Frontend : http://localhost:%FRONTEND_PORT%
echo   - Backend  : http://127.0.0.1:%BACKEND_PORT%
echo   - API Docs : http://127.0.0.1:%BACKEND_PORT%/docs
echo ============================================================
echo.
pause
