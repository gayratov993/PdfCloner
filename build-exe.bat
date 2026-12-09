@echo off
title PDF Cloner - Windows .EXE Setup Builder
echo ===================================================
echo   PDF Cloner - Setup (.exe) yaratish jarayoni
echo ===================================================
echo.
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
  echo [XATO] Node.js topilmadi. Avval https://nodejs.org saytidan Node.js o'rnating.
  pause
  exit /b 1
)

set CSC_IDENTITY_AUTO_DISCOVERY=false

echo [1/4] Kerakli paketlar o'rnatilmoqda...
call npm install --legacy-peer-deps
if %ERRORLEVEL% NEQ 0 goto :error

echo [2/4] Electron va electron-builder o'rnatilmoqda...
call npm install --no-save --legacy-peer-deps electron electron-builder
if %ERRORLEVEL% NEQ 0 goto :error

echo [3/4] Ilova yig'ilmoqda (Vite build)...
call npm run build
if %ERRORLEVEL% NEQ 0 goto :error

echo [4/4] Windows Setup (.exe) tayyorlanmoqda...
call npx electron-builder --win --config electron-builder.json
if %ERRORLEVEL% NEQ 0 goto :error

echo.
echo ===================================================
echo   TAYYOR! "dist-electron" papkasini tekshiring:
echo   PDF-Cloner-Setup-1.0.0.exe faylini do'stingizga yuborishingiz mumkin!
echo ===================================================
pause
exit /b 0

:error
echo.
echo [XATO] Yig'ish jarayonida muammo yuz berdi.
echo Agar symlink/ruxsat xatosi chiqsa, build-exe.bat ustiga sichqonchaning o'ng tugmasini bosib "Run as administrator" qiling.
pause
exit /b 1
