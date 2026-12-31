# ===========================================================================
#  EDUQUEST frontend — install and run
#  Copy this file, and the "frontend" folder next to it, into:
#      C:\Users\top10\Desktop\platform
#  Then right-click this file -> "Run with PowerShell".
# ===========================================================================

$root = "C:\Users\top10\Desktop\platform\frontend"

if (-not (Test-Path $root)) {
    Write-Host "The frontend folder was not found at $root" -ForegroundColor Red
    Write-Host "Copy the 'frontend' folder into C:\Users\top10\Desktop\platform first." -ForegroundColor Yellow
    exit 1
}

Set-Location $root

Write-Host "Installing dependencies..." -ForegroundColor Cyan
npm install

Write-Host ""
Write-Host "Done. Now start the backend (port 8092) in one terminal, then run:" -ForegroundColor Green
Write-Host "    cd $root" -ForegroundColor White
Write-Host "    npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "Then open http://localhost:5173" -ForegroundColor Green
