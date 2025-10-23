@echo off
setlocal enabledelayedexpansion

echo Stopping services...
echo.

REM Kill all processes on port 11133 (frontend)
echo Stopping frontend (port 11133)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :11133 ^| findstr LISTENING') do (
    echo   Killing process %%a
    taskkill /F /PID %%a 2>nul
    if !errorlevel! equ 0 (
        echo   Success!
    )
)

REM Kill all processes on port 11134 (backend)
echo Stopping backend (port 11134)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :11134 ^| findstr LISTENING') do (
    echo   Killing process %%a
    taskkill /F /PID %%a 2>nul
    if !errorlevel! equ 0 (
        echo   Success!
    )
)

REM Additional cleanup - kill any remaining connections
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :11133') do (
    taskkill /F /PID %%a 2>nul
)

for /f "tokens=5" %%a in ('netstat -ano ^| findstr :11134') do (
    taskkill /F /PID %%a 2>nul
)

REM Delete PID file if exists
if exist pid.txt (
    del pid.txt
    echo PID file deleted.
)

echo.
echo All services stopped!
timeout /t 3 >nul
