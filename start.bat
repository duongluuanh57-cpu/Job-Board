@echo off
chcp 65001 >nul
title Project Dev Launcher (Optimized)

echo.
echo  ======================================================
echo  [*] DANG DON DEP VA KHOI DONG SERVER TOI UU (RAM ^< 2GB)
echo  ======================================================
echo.
echo  [1/3] Dang don dẹp cac process Node.js cu...
taskkill /F /IM node.exe 2>nul
echo  -- Hoan thanh dọn dẹp.

echo.
echo  [2/3] Dang khoi dong Backend API (Port 4000)...
start "Backend API - Port 4000" cmd /k "cd /d "%~dp0code\backend-api" && echo [Backend] Installing if needed... && npm install --silent 2>nul && echo [Backend] Starting... && npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo  [3/3] Dang khoi dong Frontend Next.js (Port 3000 - Webpack Optimized)...
start "Frontend Next.js - Port 3000" cmd /k "cd /d "%~dp0code\frontend-client" && echo [Frontend] Starting... && npm run dev"

echo.
echo  ======================================================
echo  [OK] CA HAI SERVER DANG CHAY!
echo  -- Backend  : http://localhost:4000
echo  -- Frontend : http://localhost:3000
echo  -- Metrics  : http://localhost:4000/metrics
echo  -- Health   : http://localhost:4000/health
echo  ======================================================
echo.
echo  Nhan phim bat ky de thoat trinh khoi dong nay (Server van chay ngam)...
pause >nul
exit
