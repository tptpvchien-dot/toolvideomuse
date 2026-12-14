@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo [LOI] May tinh chua cai dat Node.js.
  echo Vui long tai va cai dat Node.js LTS tai: https://nodejs.org/
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/2] Dang cai dat cac thu vien can thiet ^(lan dau chay^)...
  call npm install
  if errorlevel 1 (
    echo [LOI] Cai dat thu vien that bai. Vui long kiem tra ket noi mang.
    pause
    exit /b 1
  )
)

echo [Auto-Update] Kiem tra cap nhat tu GitHub...
call node scripts/auto-update.js

echo [2/2] Kiem tra trinh duyet Playwright Chromium...
call node scripts/ensure-playwright.js

netstat -ano | findstr ":3456 " | findstr "LISTENING" >nul
if errorlevel 1 (
  wscript.exe "%~dp0launch_hidden.vbs"
  timeout /t 2 /nobreak >nul
)
start "" "http://localhost:3456"
exit
