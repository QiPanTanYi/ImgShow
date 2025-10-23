@echo off
setlocal enabledelayedexpansion

REM Delete old PID file
if exist pid.txt del pid.txt

REM Start backend server (port 11134) - hidden
start /B cmd /c "pnpm run server > nul 2>&1"

REM Wait for backend to start
timeout /t 3 /nobreak >nul

REM Get backend process PID
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :11134 ^| findstr LISTENING') do (
    set BACKEND_PID=%%a
    goto :backend_found
)
:backend_found

REM Start frontend server (port 11133) - hidden
start /B cmd /c "pnpm run dev > nul 2>&1"

REM Wait for frontend to start
timeout /t 5 /nobreak >nul

REM Get frontend process PID
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :11133 ^| findstr LISTENING') do (
    set FRONTEND_PID=%%a
    goto :frontend_found
)
:frontend_found

REM Save PID to file
echo !FRONTEND_PID!> pid.txt
echo !BACKEND_PID!>> pid.txt

REM Open browser
start http://localhost:11133

REM Exit without waiting
exit
