@echo off
rem ============================================================
rem Uninstall from the installed directory, preserving account data.
rem ============================================================
setlocal
chcp 65001 >nul 2>&1

rem Confirm before uninstalling.
choice /C YN /M "Confirm uninstall? Account backup data will be kept"
if errorlevel 2 exit /b 0

rem Read the packaged profile, defaulting to the CN client.
set "PROFILE=workbuddy-cn"
if exist "%~dp0scripts\profile-id.txt" set /p PROFILE=<"%~dp0scripts\profile-id.txt"
if /I "%PROFILE%"=="workbuddy-ai" (
  set "PRODUCT_NAME=WorkDaddy AI"
) else (
  set "PRODUCT_NAME=WorkDaddy"
)

rem Find the installed scripts, including legacy PS1-only installs.
set "APP_DIR="
if exist "%LOCALAPPDATA%\Programs\%PRODUCT_NAME%\scripts\uninstall-win.ps1" set "APP_DIR=%LOCALAPPDATA%\Programs\%PRODUCT_NAME%"
if not defined APP_DIR if exist "%LOCALAPPDATA%\Programs\WorkDaddy\scripts\uninstall-win.ps1" set "APP_DIR=%LOCALAPPDATA%\Programs\WorkDaddy"
if not defined APP_DIR if exist "%LOCALAPPDATA%\Programs\WorkDaddy AI\scripts\uninstall-win.ps1" set "APP_DIR=%LOCALAPPDATA%\Programs\WorkDaddy AI"
if not defined APP_DIR if exist "%~dp0scripts\uninstall-win.ps1" set "APP_DIR=%~dp0"

if not defined APP_DIR goto not_installed

echo Uninstall target: %APP_DIR%
echo.

rem Run the installed uninstaller by absolute path.
if exist "%APP_DIR%scripts\uninstall-win.cmd" (
  call "%APP_DIR%scripts\uninstall-win.cmd"
) else (
  rem Legacy installation: invoke PowerShell directly.
  where powershell >nul 2>nul
  if errorlevel 1 (
    echo ERROR: PowerShell was not found.
    pause
    exit /b 1
  )
  powershell -NoProfile -ExecutionPolicy Bypass -File "%APP_DIR%scripts\uninstall-win.ps1"
)
goto :eof

:not_installed
echo.
echo WorkDaddy does not appear to be installed under
echo   %LOCALAPPDATA%\Programs\WorkDaddy
echo   %LOCALAPPDATA%\Programs\WorkDaddy AI
echo Nothing to uninstall.
pause
exit /b 1
