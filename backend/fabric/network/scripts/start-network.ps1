# ChainGuard Fabric Network - Start Script (Windows PowerShell)
# This script generates crypto materials, creates the channel, and starts the network

$ErrorActionPreference = "Stop"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$NETWORK_DIR = Split-Path -Parent $SCRIPT_DIR

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ChainGuard Fabric Network - Start Script" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# Check prerequisites
Write-Host "`n[1/7] Checking prerequisites..." -ForegroundColor Yellow

# Check Docker
try {
    $dockerVersion = docker --version
    Write-Host "  Docker: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "  ERROR: Docker is not installed or not in PATH" -ForegroundColor Red
    exit 1
}

# Check Docker Compose
try {
    $composeVersion = docker-compose --version
    Write-Host "  Docker Compose: $composeVersion" -ForegroundColor Green
} catch {
    Write-Host "  ERROR: Docker Compose is not installed or not in PATH" -ForegroundColor Red
    exit 1
}

# Set environment variables
$env:FABRIC_CFG_PATH = $NETWORK_DIR
$env:CHANNEL_NAME = "evidence-channel"
$env:CHAINCODE_NAME = "evidence"
$env:CHAINCODE_VERSION = "1.0"

# Clean up previous artifacts
Write-Host "`n[2/7] Cleaning up previous artifacts..." -ForegroundColor Yellow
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

# Stop any running containers
Write-Host "`n[3/7] Stopping any existing containers..." -ForegroundColor Yellow
Push-Location $NETWORK_DIR
$ErrorActionPreference = "SilentlyContinue"
docker-compose down --volumes --remove-orphans 2>&1 | Out-Null
$ErrorActionPreference = "Stop"
Pop-Location
Write-Host "  Containers stopped" -ForegroundColor Green

# Create directories
Write-Host "`n[4/7] Creating directories..." -ForegroundColor Yellow
New-Item -ItemType Directory -Force -Path "$NETWORK_DIR\crypto-config" | Out-Null
New-Item -ItemType Directory -Force -Path "$NETWORK_DIR\channel-artifacts" | Out-Null
Write-Host "  Directories created" -ForegroundColor Green


# Generate crypto materials using cryptogen
Write-Host "`n[5/7] Generating crypto materials..." -ForegroundColor Yellow

# Pull Fabric tools image if not present
Write-Host "  Pulling Fabric tools image..." -ForegroundColor Gray
docker pull hyperledger/fabric-tools:2.5

# Generate crypto materials using Docker
Write-Host "  Running cryptogen..." -ForegroundColor Gray
docker run --rm `
    -v "${NETWORK_DIR}:/config" `
    -w /config `
    hyperledger/fabric-tools:2.5 `
    cryptogen generate --config=/config/crypto-config.yaml --output=/config/crypto-config

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to generate crypto materials" -ForegroundColor Red
    exit 1
}
Write-Host "  Crypto materials generated" -ForegroundColor Green

# Generate genesis block and channel configuration
Write-Host "`n[6/7] Generating channel artifacts..." -ForegroundColor Yellow

# Generate genesis block
Write-Host "  Generating genesis block..." -ForegroundColor Gray
docker run --rm `
    -v "${NETWORK_DIR}:/config" `
    -w /config `
    -e FABRIC_CFG_PATH=/config `
    hyperledger/fabric-tools:2.5 `
    configtxgen -profile ChainGuardOrdererGenesis -channelID system-channel -outputBlock /config/channel-artifacts/genesis.block

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to generate genesis block" -ForegroundColor Red
    exit 1
}
Write-Host "  Genesis block generated" -ForegroundColor Green

# Generate channel transaction
Write-Host "  Generating channel transaction..." -ForegroundColor Gray
docker run --rm `
    -v "${NETWORK_DIR}:/config" `
    -w /config `
    -e FABRIC_CFG_PATH=/config `
    hyperledger/fabric-tools:2.5 `
    configtxgen -profile EvidenceChannel -outputCreateChannelTx /config/channel-artifacts/evidence-channel.tx -channelID evidence-channel

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to generate channel transaction" -ForegroundColor Red
    exit 1
}
Write-Host "  Channel transaction generated" -ForegroundColor Green

# Generate anchor peer update
Write-Host "  Generating anchor peer update..." -ForegroundColor Gray
docker run --rm `
    -v "${NETWORK_DIR}:/config" `
    -w /config `
    -e FABRIC_CFG_PATH=/config `
    hyperledger/fabric-tools:2.5 `
    configtxgen -profile EvidenceChannel -outputAnchorPeersUpdate /config/channel-artifacts/Org1MSPanchors.tx -channelID evidence-channel -asOrg Org1MSP

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to generate anchor peer update" -ForegroundColor Red
    exit 1
}
Write-Host "  Anchor peer update generated" -ForegroundColor Green

# Start the network
Write-Host "`n[7/7] Starting Fabric network..." -ForegroundColor Yellow
Push-Location $NETWORK_DIR
docker-compose up -d
Pop-Location

# Wait for containers to start
Write-Host "  Waiting for containers to start (30 seconds)..." -ForegroundColor Gray
Start-Sleep -Seconds 30

# Check container status
Write-Host "`n  Container Status:" -ForegroundColor Yellow
docker ps --filter "network=chainguard_network" --format "table {{.Names}}\t{{.Status}}"

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "  Network Started Successfully!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "`nNext steps:"
Write-Host "  1. Run: .\scripts\create-channel.ps1"
Write-Host "  2. Run: .\scripts\deploy-chaincode.ps1"
Write-Host ""
