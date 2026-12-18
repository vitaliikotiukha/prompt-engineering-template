@echo off
title F1 PitWall Fullstack
echo ========================================================
echo   F1 PitWall Fullstack Launching (Backend + Frontend)
echo ========================================================

echo [1/2] Starting Backend Server (Express on port 3000)...
start "F1 PitWall Backend" cmd /k "cd /d "%~dp0backend" && npm run dev"

echo [2/2] Starting Frontend Client (Vite on port 5174)...
start "F1 PitWall Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Both servers have been launched in separate windows!
echo Backend:  http://localhost:3000
echo Frontend: http://localhost:5174
echo.

