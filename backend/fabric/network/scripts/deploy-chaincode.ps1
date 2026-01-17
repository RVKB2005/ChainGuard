# ChainGuard Fabric Network - Deploy Chaincode Script (Windows PowerShell)
# This script packages, installs, and commits the evidence chaincode

$ErrorActionPreference = "Stop"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$NETWORK_DIR = Split-Path -Parent $SCRIPT_DIR

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ChainGuard - Deploy Chaincode Script" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

$CHANNEL_NAME = "evidence-channel"
$CHAINCODE_NAME = "evidence"
$CHAINCODE_VERSION = "1.0"
$CHAINCODE_SEQUENCE = 1
$CHAINCODE_PATH = "/opt/gopath/src/github.com/hyperledger/fabric/peer/chaincode/evidence"
$ORDERER_CA = "/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/chainguard.com/orderers/orderer.chainguard.com/msp/tlscacerts/tlsca.chainguard.com-cert.pem"
$PEER_TLS = "/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/org1.chainguard.com/peers/peer0.org1.chainguard.com/tls/ca.crt"

# Vendor chaincode dependencies
Write-Host "`n[1/6] Vendoring chaincode dependencies..." -ForegroundColor Yellow

Write-Host "  Downloading Go dependencies..." -ForegroundColor Gray
docker exec cli sh -c "cd $CHAINCODE_PATH && go mod tidy"

Write-Host "  Creating vendor directory..." -ForegroundColor Gray
docker exec cli sh -c "cd $CHAINCODE_PATH && go mod vendor"

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to vendor dependencies" -ForegroundColor Red
    exit 1
}
Write-Host "  Dependencies vendored" -ForegroundColor Green

# Package chaincode
Write-Host "`n[2/6] Packaging chaincode..." -ForegroundColor Yellow

$CC_LABEL = "${CHAINCODE_NAME}_${CHAINCODE_VERSION}"
$CC_PACKAGE = "${CHAINCODE_NAME}.tar.gz"

docker exec cli peer lifecycle chaincode package $CC_PACKAGE --path $CHAINCODE_PATH --lang golang --label $CC_LABEL

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to package chaincode" -ForegroundColor Red
    exit 1
}
Write-Host "  Chaincode packaged" -ForegroundColor Green

# Install chaincode on peer
Write-Host "`n[3/6] Installing chaincode on peer..." -ForegroundColor Yellow

docker exec cli peer lifecycle chaincode install $CC_PACKAGE

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to install chaincode" -ForegroundColor Red
    exit 1
}
Write-Host "  Chaincode installed" -ForegroundColor Green

# Get package ID
Write-Host "`n[4/6] Getting package ID..." -ForegroundColor Yellow

$queryOutput = docker exec cli peer lifecycle chaincode queryinstalled 2>&1 | Out-String
$match = [regex]::Match($queryOutput, "Package ID: ([^,]+), Label: $CC_LABEL")
if ($match.Success) {
    $PACKAGE_ID = $match.Groups[1].Value
} else {
    Write-Host "  ERROR: Could not find package ID" -ForegroundColor Red
    Write-Host "  Query output: $queryOutput" -ForegroundColor Gray
    exit 1
}

Write-Host "  Package ID: $PACKAGE_ID" -ForegroundColor Gray

# Approve chaincode for org
Write-Host "`n[5/6] Approving chaincode for Org1..." -ForegroundColor Yellow

docker exec cli peer lifecycle chaincode approveformyorg -o orderer.chainguard.com:7050 --channelID $CHANNEL_NAME --name $CHAINCODE_NAME --version $CHAINCODE_VERSION --package-id $PACKAGE_ID --sequence $CHAINCODE_SEQUENCE --tls --cafile $ORDERER_CA

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to approve chaincode" -ForegroundColor Red
    exit 1
}
Write-Host "  Chaincode approved" -ForegroundColor Green

# Check commit readiness
Write-Host "`n  Checking commit readiness..." -ForegroundColor Gray
docker exec cli peer lifecycle chaincode checkcommitreadiness --channelID $CHANNEL_NAME --name $CHAINCODE_NAME --version $CHAINCODE_VERSION --sequence $CHAINCODE_SEQUENCE --output json

# Commit chaincode
Write-Host "`n[6/6] Committing chaincode to channel..." -ForegroundColor Yellow

docker exec cli peer lifecycle chaincode commit -o orderer.chainguard.com:7050 --channelID $CHANNEL_NAME --name $CHAINCODE_NAME --version $CHAINCODE_VERSION --sequence $CHAINCODE_SEQUENCE --tls --cafile $ORDERER_CA --peerAddresses peer0.org1.chainguard.com:7051 --tlsRootCertFiles $PEER_TLS

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to commit chaincode" -ForegroundColor Red
    exit 1
}
Write-Host "  Chaincode committed" -ForegroundColor Green

# Verify deployment
Write-Host "`n  Verifying chaincode deployment..." -ForegroundColor Yellow
docker exec cli peer lifecycle chaincode querycommitted --channelID $CHANNEL_NAME --name $CHAINCODE_NAME

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "  Chaincode Deployed Successfully!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "`nChaincode: $CHAINCODE_NAME v$CHAINCODE_VERSION"
Write-Host "Channel: $CHANNEL_NAME"
Write-Host "`nThe network is now ready for use!"
Write-Host ""
