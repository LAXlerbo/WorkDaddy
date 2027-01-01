@echo off
rem ============================================================
rem Run only from the installed directory. Account data is preserved.
rem ============================================================
setlocal
chcp 65001 >nul 2>&1

where powershell >nul 2>nul
if errorlevel 1 (
  echo ERROR: PowerShell was not found.
  pause
  exit /b 1
)

if not exist "%~dp0uninstall-win.ps1" (
  echo ERROR: uninstall-win.ps1 was not found beside this file.
  pause
  exit /b 3
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0uninstall-win.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if "%EXIT_CODE%"=="0" (
  powershell -NoProfile -Command "$b='5Y246L295a6M5oiQ77yM6LSm5Y+35aSH5Lu95pWw5o2u5bey5L+d55WZ77yI5ZyoICVBUFBEQVRBJVxXb3JrRGFkZHnvvInjgII='; [Console]::OutputEncoding=[Text.Encoding]::UTF8; [Console]::WriteLine([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b)))"
  powershell -NoProfile -Command "$b='5aaC6ZyA5ZCM5pe25Yig6Zmk6LSm5Y+35aSH5Lu977yM6K+36L+Q6KGMIHNjcmlwdHNcdW5pbnN0YWxsLXdpbi5wczEgLVJlbW92ZURhdGE='; [Console]::OutputEncoding=[Text.Encoding]::UTF8; [Console]::WriteLine([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($b)))"
) else (
  echo ERROR: uninstall failed with code %EXIT_CODE%. See the output above.
  echo If WorkDaddy is running with higher privileges, close it first and retry.
)
pause
