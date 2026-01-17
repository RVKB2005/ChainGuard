# ChainGuard Fabric Network - Stop Script (Windows PowerShell)
# This script stops and cleans up the Fabric network

$ErrorActionPreference = "Stop"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$NETWORK_DIR = Split-Path -Parent $SCRIPT_DIR

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ChainGuard - Stop Network Script" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# Stop containers
Write-Host "`n[1/3] Stopping containers..." -ForegroundColor Yellow
Push-Location $NETWORK_DIR
docker-compose down --volumes --remove-orphans
Pop-Location
Write-Host "  Containers stopped" -ForegroundColor Green

# Remove chaincode containers
Write-Host "`n[2/3] Removing chaincode containers..." -ForegroundColor Yellow
$chaincodeContainers = docker ps -a --filter "name=dev-peer" -q
if ($chaincodeContainers) {
    docker rm -f $chaincodeContainers
    Write-Host "  Chaincode containers removed" -ForegroundColor Green
} else {
    Write-Host "  No chaincode containers found" -ForegroundColor Gray
}

# Remove chaincode images
Write-Host "`n[3/3] Removing chaincode images..." -ForegroundColor Yellow
$chaincodeImages = docker images --filter "reference=dev-peer*" -q
if ($chaincodeImages) {
    docker rmi -f $chaincodeImages
    Write-Host "  Chaincode images removed" -ForegroundColor Green
} else {
    Write-Host "  No chaincode images found" -ForegroundColor Gray
}

# Optional: Clean up crypto materials
$cleanCrypto = Read-Host "`nDo you want to remove crypto materials and channel artifacts? (y/N)"
if ($cleanCrypto -eq "y" -or $cleanCrypto -eq "Y") {
    Write-Host "`nRemoving crypto materials..." -ForegroundColor Yellow
    $artifactDirs = @(
        "$NETWORK_DIR\crypto-config",
        "$NETWORK_DIR\channel-artifacts"
    )
    foreach ($dir in $artifactDirs) {
        if (Test-Path $dir) {
            Remove-Item -Recurse -Force $dir
            Write-Host "  Removed: $dir" -ForegroundColor Gray
        }
    }
    Write-Host "  Crypto materials removed" -ForegroundColor Green
}

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "  Network Stopped Successfully!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
