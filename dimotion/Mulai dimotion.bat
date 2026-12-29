@echo off
title dimotion
cd /d "%~dp0"
(
  set "N=node"
  if exist "%LOCALAPPDATA%\dimotion\node\node.exe" set "N=%LOCALAPPDATA%\dimotion\node\node.exe"
  call :jalan
  exit /b
)
:jalan
(
  if "%N%"=="node" where node >nul 2>nul || (
    echo Node.js belum terpasang. Jalankan "Pasang dimotion.bat" dulu.
    pause
    exit /b 1
  )
  "%N%" dimotion.mjs
  if errorlevel 74 if not errorlevel 75 exit
  if errorlevel 75 if not errorlevel 76 (
    set "TANPA_BUKA=1"
    start "" "%~f0"
    exit
  )
  pause
  exit /b
)
