@echo off
rem ============================================================
rem Install from the package root. Use absolute paths throughout.
rem
rem Locate the package root, including nested legacy layouts.
rem ============================================================
setlocal
chcp 65001 >nul 2>&1

rem Start at the directory containing this entry point.
set "PKGROOT=%~dp0"
:locate_root
if exist "%PKGROOT%scripts\install-win.ps1" goto root_ok
rem Walk up one level for nested packages.
if exist "%PKGROOT%..\scripts\install-win.ps1" (
  for %%R in ("%PKGROOT%..") do set "PKGROOT=%%~fR\"
  goto locate_root
)
goto root_missing

:root_ok
echo Package root: %PKGROOT%

if not exist "%PKGROOT%scripts\install-win.cmd"  goto root_missing
if not exist "%PKGROOT%scripts\install-win.ps1"  goto root_missing
if not exist "%PKGROOT%scripts\daemon.js"        goto root_missing

call "%PKGROOT%scripts\install-win.cmd"
goto :eof

:root_missing
echo.
echo ERROR: required installation files were not found.
echo Run this file from the top level of the extracted WorkDaddy zip.
echo The top level must contain Install-WorkDaddy.cmd and the scripts folder.
echo.
echo Expected: Install-WorkDaddy.cmd beside scripts\.
pause
exit /b 1
