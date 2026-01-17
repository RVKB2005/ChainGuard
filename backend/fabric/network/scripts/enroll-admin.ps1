# ChainGuard - Enroll Admin User Script (Windows PowerShell)
# This script enrolls the admin user and creates the wallet

$ErrorActionPreference = "Stop"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$NETWORK_DIR = Split-Path -Parent $SCRIPT_DIR
$BACKEND_DIR = Split-Path -Parent (Split-Path -Parent $NETWORK_DIR)

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ChainGuard - Enroll Admin Script" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# Create wallet directory
$WALLET_PATH = "$BACKEND_DIR\wallet"
if (-not (Test-Path $WALLET_PATH)) {
    New-Item -ItemType Directory -Force -Path $WALLET_PATH | Out-Null
    Write-Host "Created wallet directory: $WALLET_PATH" -ForegroundColor Green
}

# Check if admin identity already exists
$ADMIN_PATH = "$WALLET_PATH\admin.id"
if (Test-Path $ADMIN_PATH) {
    Write-Host "Admin identity already exists in wallet" -ForegroundColor Yellow
    $overwrite = Read-Host "Do you want to re-enroll? (y/N)"
    if ($overwrite -ne "y" -and $overwrite -ne "Y") {
        Write-Host "Skipping enrollment" -ForegroundColor Gray
        exit 0
    }
}

Write-Host "`nEnrolling admin user..." -ForegroundColor Yellow

# The backend service will automatically enroll admin on first connection
# This script just ensures the wallet directory exists and provides instructions

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "  Setup Complete!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "`nThe admin user will be automatically enrolled when the backend starts."
Write-Host "Make sure the Fabric network is running before starting the backend."
Write-Host "`nTo start the backend:"
Write-Host "  cd $BACKEND_DIR"
Write-Host "  npm run dev"
Write-Host ""
