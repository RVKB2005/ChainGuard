# ChainGuard Fabric Network - Complete Setup Script (Windows PowerShell)
# This script runs all setup steps in order

$ErrorActionPreference = "Stop"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ChainGuard - Complete Network Setup" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "This script will:" -ForegroundColor Yellow
Write-Host "  1. Start the Fabric network (generate crypto, start containers)"
Write-Host "  2. Create the evidence channel"
Write-Host "  3. Deploy the evidence chaincode"
Write-Host "  4. Set up the admin wallet"
Write-Host ""

$confirm = Read-Host "Continue? (Y/n)"
if ($confirm -eq "n" -or $confirm -eq "N") {
    Write-Host "Setup cancelled" -ForegroundColor Yellow
    exit 0
}

# Step 1: Start Network
Write-Host "`n" -ForegroundColor Cyan
Write-Host "========== STEP 1: Starting Network ==========" -ForegroundColor Cyan
& "$SCRIPT_DIR\start-network.ps1"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to start network" -ForegroundColor Red
    exit 1
}

# Step 2: Create Channel
Write-Host "`n" -ForegroundColor Cyan
Write-Host "========== STEP 2: Creating Channel ==========" -ForegroundColor Cyan
& "$SCRIPT_DIR\create-channel.ps1"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to create channel" -ForegroundColor Red
    exit 1
}

# Step 3: Deploy Chaincode
Write-Host "`n" -ForegroundColor Cyan
Write-Host "========== STEP 3: Deploying Chaincode ==========" -ForegroundColor Cyan
& "$SCRIPT_DIR\deploy-chaincode.ps1"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to deploy chaincode" -ForegroundColor Red
    exit 1
}

# Step 4: Setup Wallet
Write-Host "`n" -ForegroundColor Cyan
Write-Host "========== STEP 4: Setting Up Wallet ==========" -ForegroundColor Cyan
& "$SCRIPT_DIR\enroll-admin.ps1"

Write-Host "`n" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Green
Write-Host "  SETUP COMPLETE!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""
Write-Host "Network Components:" -ForegroundColor Yellow
Write-Host "  - CA:      https://localhost:7054"
Write-Host "  - Orderer: grpcs://localhost:7050"
Write-Host "  - Peer:    grpcs://localhost:7051"
Write-Host ""
Write-Host "Channel: evidence-channel"
Write-Host "Chaincode: evidence v1.0"
Write-Host ""
Write-Host "To start the backend:" -ForegroundColor Yellow
Write-Host "  cd backend"
Write-Host "  npm run dev"
Write-Host ""
Write-Host "To stop the network:" -ForegroundColor Yellow
Write-Host "  .\scripts\stop-network.ps1"
Write-Host ""
