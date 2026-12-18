# F1 PitWall Fullstack PowerShell Launcher
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  F1 PitWall Fullstack Launching (Backend + Frontend)" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "`n[1/2] Starting Backend Server (Express on http://localhost:3000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$scriptDir\backend'; npm run dev"

Write-Host "[2/2] Starting Frontend Client (Vite on http://localhost:5174)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$scriptDir\frontend'; npm run dev"

Write-Host "`nBoth servers launched successfully in separate PowerShell windows!" -ForegroundColor Cyan
Write-Host "Backend API:  http://localhost:3000/api/f1/next-race"
Write-Host "Frontend App: http://localhost:5174"

