# ChainGuard Fabric Network - Create Channel Script (Windows PowerShell)
# This script creates the evidence channel and joins the peer

$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$NETWORK_DIR = Split-Path -Parent $SCRIPT_DIR

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ChainGuard - Create Channel Script" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

$CHANNEL_NAME = "evidence-channel"
$ORDERER_CA = "/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/chainguard.com/orderers/orderer.chainguard.com/msp/tlscacerts/tlsca.chainguard.com-cert.pem"

# Create the channel
Write-Host "`n[1/3] Creating channel: $CHANNEL_NAME..." -ForegroundColor Yellow

$ErrorActionPreference = "Continue"
docker exec cli peer channel create -o orderer.chainguard.com:7050 -c $CHANNEL_NAME -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/evidence-channel.tx --tls --cafile $ORDERER_CA 2>&1 | Out-Host

# Check if channel block was created
Start-Sleep -Seconds 2
$blockCheck = docker exec cli ls -la 2>&1 | Out-String
if ($blockCheck -match "evidence-channel.block") {
    Write-Host "  Channel created successfully" -ForegroundColor Green
} else {
    Write-Host "  Channel may already exist, fetching genesis block..." -ForegroundColor Yellow
    docker exec cli peer channel fetch 0 "$CHANNEL_NAME.block" -o orderer.chainguard.com:7050 -c $CHANNEL_NAME --tls --cafile $ORDERER_CA 2>&1 | Out-Host
}

# Wait a moment
Start-Sleep -Seconds 3

# Join peer to channel
Write-Host "`n[2/3] Joining peer to channel..." -ForegroundColor Yellow

$BLOCK_FILE = "$CHANNEL_NAME.block"
docker exec cli peer channel join -b $BLOCK_FILE 2>&1 | Out-Host

Start-Sleep -Seconds 2

# Verify join
$channelList = docker exec cli peer channel list 2>&1 | Out-String
if ($channelList -match $CHANNEL_NAME) {
    Write-Host "  Peer joined channel successfully" -ForegroundColor Green
} else {
    Write-Host "  WARNING: Could not verify channel join" -ForegroundColor Yellow
}

# Update anchor peers
Write-Host "`n[3/3] Updating anchor peers..." -ForegroundColor Yellow

docker exec cli peer channel update -o orderer.chainguard.com:7050 -c $CHANNEL_NAME -f /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/Org1MSPanchors.tx --tls --cafile $ORDERER_CA 2>&1 | Out-Host

Write-Host "  Anchor peers updated" -ForegroundColor Green

# Verify channel
Write-Host "`n  Channel membership:" -ForegroundColor Yellow
docker exec cli peer channel list

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "  Channel Setup Complete!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "`nNext step: Run .\deploy-ccaas.ps1"
Write-Host ""
