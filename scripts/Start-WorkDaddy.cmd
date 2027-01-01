@echo off
rem ============================================================
rem Use the same native launcher as the installed edition.
rem ============================================================
setlocal
chcp 65001 >nul 2>&1
echo WorkDaddy launcher starting...
if not exist "%~dp0WorkDaddyLauncher.exe" (
  echo ERROR: %~dp0WorkDaddyLauncher.exe was not found.
  pause
  exit /b 1
)
"%~dp0WorkDaddyLauncher.exe"
exit /b %ERRORLEVEL%
