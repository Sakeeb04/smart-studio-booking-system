@echo off
setlocal

REM ============================================================
REM Smart Studio Booking System - Automatic Custom Port Launcher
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
echo   Smart Studio Booking System - Auto Launcher
echo   Backend  Port : %BACKEND_PORT%
echo   Frontend Port : %FRONTEND_PORT%
echo ============================================================
echo.

REM Check backend .env
if not exist "%BACKEND_DIR%\.env" (
    echo [WARNING] backend-api\.env not found!
    echo           Copy backend-api\.env.example to backend-api\.env
    echo           and set your PostgreSQL DATABASE_URL.
    echo.
)

REM Prefer local Python virtualenv if present (no quote-escaping issues)
if exist "%BACKEND_DIR%\.venv\Scripts\python.exe" (
    set "PATH=%BACKEND_DIR%\.venv\Scripts;%PATH%"
) else if exist "%BACKEND_DIR%\venv\Scripts\python.exe" (
    set "PATH=%BACKEND_DIR%\venv\Scripts;%PATH%"
) else if exist "%ROOT_DIR%\.venv\Scripts\python.exe" (
    set "PATH=%ROOT_DIR%\.venv\Scripts;%PATH%"
)

REM Auto-install frontend dependencies if missing
if not exist "%FRONTEND_DIR%\node_modules" (
    echo [Setup] Installing frontend dependencies (first run)...
    pushd "%FRONTEND_DIR%"
    call npm install
    popd
    echo.
)

REM Export API URL cleanly (no trailing spaces) for Vite child process
set "VITE_API_URL=http://127.0.0.1:%BACKEND_PORT%/api"

echo [1/3] Starting FastAPI Backend on http://127.0.0.1:%BACKEND_PORT% ...
start "Smart Studio Backend (Port %BACKEND_PORT%)" /D "%BACKEND_DIR%" cmd /k python -m uvicorn app.main:app --reload --host 127.0.0.1 --port %BACKEND_PORT%

echo [2/3] Starting Vite Frontend on http://localhost:%FRONTEND_PORT% ...
start "Smart Studio Frontend (Port %FRONTEND_PORT%)" /D "%FRONTEND_DIR%" cmd /k npm run dev -- --port %FRONTEND_PORT% --strictPort

echo [3/3] Opening browser at http://localhost:%FRONTEND_PORT% ...
timeout /t 4 /nobreak >nul
start "" "http://localhost:%FRONTEND_PORT%"

echo.
echo ============================================================
echo   Application started:
echo   - Frontend : http://localhost:%FRONTEND_PORT%
echo   - Backend  : http://127.0.0.1:%BACKEND_PORT%
echo   - API Docs : http://127.0.0.1:%BACKEND_PORT%/docs
echo ============================================================
exit /b 0
