@echo off
setlocal
title Pasang dimotion
cd /d "%~dp0"
if not exist "%~dp0dimotion\pasang.mjs" goto belum
set "D=%LOCALAPPDATA%\dimotion"
set "N=%D%\node\node.exe"
if exist "%N%" goto pasang
set "N=node"
node -e "process.exit(+process.versions.node.split('.')[0]>=20?0:1)" >nul 2>nul && goto pasang

set "V=node-v26.15.1-win-x64"
set "H=d2547f11d5f9b9d227c73ae32ce7c47ea9acfdf1fe77421268909c5e0c37de1e"
echo.
echo dimotion membutuhkan Node.js, dan belum ada di komputer ini.
echo.
echo   Yang diambil  : Node.js 26.15.1 dari nodejs.org, sekitar 41 MB
echo   Dipasang di   : %D%\node
echo   Hanya untuk akunmu, tanpa hak admin.
echo.
choice /c YT /n /m "Lanjutkan? Tekan Y untuk ya, T untuk batal: "
if errorlevel 2 goto batal
if not exist "%D%" mkdir "%D%"
echo Mengambil Node.js...
curl.exe -fL --retry 3 -o "%D%\node.zip" "https://nodejs.org/dist/v26.15.1/%V%.zip" || goto gagal
certutil -hashfile "%D%\node.zip" SHA256 | findstr /i "%H%" >nul || goto sidik
if exist "%D%\node.baru" rmdir /s /q "%D%\node.baru"
mkdir "%D%\node.baru"
tar.exe -xf "%D%\node.zip" -C "%D%\node.baru" || goto gagal
if exist "%D%\node" rmdir /s /q "%D%\node"
move "%D%\node.baru\%V%" "%D%\node" >nul || goto gagal
rmdir /s /q "%D%\node.baru"
del "%D%\node.zip"
set "N=%D%\node\node.exe"

:pasang
"%N%" "%~dp0dimotion\pasang.mjs"
echo.
pause
exit /b

:belum
echo.
echo Berkas ini harus dijalankan dari folder yang sudah diekstrak.
echo Klik kanan zip dimotion, pilih "Extract All" atau "Ekstrak Semua",
echo lalu buka folder hasilnya dan klik dua kali "Pasang dimotion.bat" di sana.
echo.
pause
exit /b 1

:batal
echo Dibatalkan. Tidak ada yang dipasang.
pause
exit /b 1

:sidik
del "%D%\node.zip"
echo Berkas Node.js yang terunduh tidak cocok dengan sidik resminya, jadi tidak dipakai.
echo Coba jalankan lagi.
pause
exit /b 1

:gagal
echo.
echo Node.js belum bisa diambil. Periksa koneksi internetnya, lalu jalankan lagi.
echo Cara lain, lewat PowerShell: winget install OpenJS.NodeJS.LTS
pause
exit /b 1
