# stop.bat - Dung tat ca server dang chay
@echo off
chcp 65001 >nul
title Stop All Servers

echo.
echo  [*] Dang dung tat ca Node.js processes...
taskkill /F /IM node.exe 2>nul
if %errorlevel%==0 (
    echo  [OK] Da dung tat ca server.
) else (
    echo  [!] Khong co server nao dang chay.
)
echo.
pause
