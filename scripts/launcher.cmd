@echo off
rem Start the local WorkDaddy launcher.
setlocal EnableExtensions
rem Hidden shortcut launches have no console; chcp can block while cmd creates
rem a hidden console host, so keep the inherited code page in that mode.
if /i not "%WBSWITCH_NO_PAUSE%"=="1" chcp 65001 >nul 2>&1
cd /d "%~dp0" >nul 2>&1

rem Print an ASCII startup marker.
echo WorkDaddy launcher starting...

rem Prefer bundled Node, then managed Node, then PATH.
set "NODE="
if exist "%~dp0runtime\node\node.exe" set "NODE=%~dp0runtime\node\node.exe"
for /d %%d in ("%USERPROFILE%\.workbuddy\binaries\node\versions\*") do (
  if not defined NODE if exist "%%d\node.exe" set "NODE=%%d\node.exe"
)
if not defined NODE set "NODE=node"

if not exist "%~dp0win-launcher.js" (
  echo ERROR: win-launcher.js was not found in the launcher directory.
  pause
  exit /b 1
)

echo Checking the WorkDaddy Node runtime...
"%NODE%" --experimental-sqlite "%~dp0win-launcher.js" %*
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if "%EXIT_CODE%"=="0" (
  echo Done: WorkDaddy is ready.
  exit /b 0
) else (
  echo ERROR: launcher exited with code %EXIT_CODE%.
  echo Log: %APPDATA%\WorkDaddy\launcher.log
)
if /i "%WBSWITCH_NO_PAUSE%"=="1" exit /b %EXIT_CODE%
pause
