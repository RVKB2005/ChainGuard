# ChainGuard - Deploy Chaincode as a Service (CCaaS)
# This avoids Docker-in-Docker issues on Windows/WSL2

$ErrorActionPreference = "Stop"
$SCRIPT_DIR = Split-Path -Parent $MyInvocation.MyCommand.Path
$NETWORK_DIR = Split-Path -Parent $SCRIPT_DIR
$CHAINCODE_DIR = "$NETWORK_DIR\..\chaincode\evidence"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ChainGuard - Deploy CCaaS" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

$CHANNEL_NAME = "evidence-channel"
$CHAINCODE_NAME = "evidence"
$CHAINCODE_VERSION = "1.0"
$CHAINCODE_SEQUENCE = 1
$CC_LABEL = "${CHAINCODE_NAME}_${CHAINCODE_VERSION}"
$ORDERER_CA = "/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/chainguard.com/orderers/orderer.chainguard.com/msp/tlscacerts/tlsca.chainguard.com-cert.pem"
$PEER_TLS = "/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/org1.chainguard.com/peers/peer0.org1.chainguard.com/tls/ca.crt"

# Step 1: Build chaincode Docker image
Write-Host "`n[1/7] Building chaincode Docker image..." -ForegroundColor Yellow
Push-Location $CHAINCODE_DIR
docker build -t chainguard/evidence-chaincode:1.0 .
Pop-Location

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to build chaincode image" -ForegroundColor Red
    exit 1
}
Write-Host "  Chaincode image built" -ForegroundColor Green

# Step 2: Create connection.json for CCaaS
Write-Host "`n[2/7] Creating CCaaS package..." -ForegroundColor Yellow

$connectionJson = '{"address":"chaincode.evidence:9999","dial_timeout":"10s","tls_required":false}'
$metadataJson = '{"type":"ccaas","label":"' + $CC_LABEL + '"}'

# Create temp directory for package
$tempDir = "$env:TEMP\ccaas_package"
if (Test-Path $tempDir) { Remove-Item -Recurse -Force $tempDir }
New-Item -ItemType Directory -Path $tempDir | Out-Null
New-Item -ItemType Directory -Path "$tempDir\code" | Out-Null

# Write files without BOM
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText("$tempDir\code\connection.json", $connectionJson, $utf8NoBom)
[System.IO.File]::WriteAllText("$tempDir\metadata.json", $metadataJson, $utf8NoBom)

# Create the tar.gz package using docker (to ensure Linux-compatible tar)
docker run --rm -v "${tempDir}:/work" alpine sh -c "cd /work/code && tar -czf ../code.tar.gz . && cd /work && tar -czf chaincode.tar.gz code.tar.gz metadata.json"
Copy-Item "$tempDir\chaincode.tar.gz" "$NETWORK_DIR\${CHAINCODE_NAME}.tar.gz"

Write-Host "  CCaaS package created" -ForegroundColor Green

# Step 3: Copy package to CLI container
Write-Host "`n[3/7] Copying package to CLI..." -ForegroundColor Yellow
docker cp "$NETWORK_DIR\${CHAINCODE_NAME}.tar.gz" cli:/opt/gopath/src/github.com/hyperledger/fabric/peer/
Write-Host "  Package copied" -ForegroundColor Green

# Step 4: Install chaincode package
Write-Host "`n[4/7] Installing chaincode package..." -ForegroundColor Yellow
docker exec cli peer lifecycle chaincode install "${CHAINCODE_NAME}.tar.gz"

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to install chaincode" -ForegroundColor Red
    exit 1
}
Write-Host "  Chaincode installed" -ForegroundColor Green

# Step 5: Get package ID
Write-Host "`n[5/7] Getting package ID..." -ForegroundColor Yellow
$queryOutput = docker exec cli peer lifecycle chaincode queryinstalled 2>&1 | Out-String
$match = [regex]::Match($queryOutput, "Package ID: ([^,]+), Label: $CC_LABEL")
if ($match.Success) {
    $PACKAGE_ID = $match.Groups[1].Value.Trim()
} else {
    Write-Host "  ERROR: Could not find package ID" -ForegroundColor Red
    Write-Host "  Query output: $queryOutput" -ForegroundColor Gray
    exit 1
}
Write-Host "  Package ID: $PACKAGE_ID" -ForegroundColor Gray

# Step 6: Start chaincode container with correct CCID
Write-Host "`n[6/7] Starting chaincode container..." -ForegroundColor Yellow

# Stop existing chaincode container if running
docker stop chaincode.evidence 2>$null
docker rm chaincode.evidence 2>$null

# Start with correct package ID
docker run -d --name chaincode.evidence `
    --network chainguard_network `
    -e CHAINCODE_SERVER_ADDRESS=0.0.0.0:9999 `
    -e "CHAINCODE_ID=$PACKAGE_ID" `
    -p 9999:9999 `
    chainguard/evidence-chaincode:1.0

Start-Sleep -Seconds 5

# Check if running
$ccStatus = docker ps --filter "name=chaincode.evidence" --format "{{.Status}}"
if (-not $ccStatus) {
    Write-Host "  ERROR: Chaincode container failed to start" -ForegroundColor Red
    docker logs chaincode.evidence
    exit 1
}
Write-Host "  Chaincode container running" -ForegroundColor Green

# Step 7: Approve and commit chaincode
Write-Host "`n[7/7] Approving and committing chaincode..." -ForegroundColor Yellow

docker exec cli peer lifecycle chaincode approveformyorg -o orderer.chainguard.com:7050 --channelID $CHANNEL_NAME --name $CHAINCODE_NAME --version $CHAINCODE_VERSION --package-id $PACKAGE_ID --sequence $CHAINCODE_SEQUENCE --tls --cafile $ORDERER_CA

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to approve chaincode" -ForegroundColor Red
    exit 1
}
Write-Host "  Chaincode approved" -ForegroundColor Green

# Check commit readiness
Write-Host "  Checking commit readiness..." -ForegroundColor Gray
docker exec cli peer lifecycle chaincode checkcommitreadiness --channelID $CHANNEL_NAME --name $CHAINCODE_NAME --version $CHAINCODE_VERSION --sequence $CHAINCODE_SEQUENCE --output json

# Commit
docker exec cli peer lifecycle chaincode commit -o orderer.chainguard.com:7050 --channelID $CHANNEL_NAME --name $CHAINCODE_NAME --version $CHAINCODE_VERSION --sequence $CHAINCODE_SEQUENCE --tls --cafile $ORDERER_CA --peerAddresses peer0.org1.chainguard.com:7051 --tlsRootCertFiles $PEER_TLS

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ERROR: Failed to commit chaincode" -ForegroundColor Red
    exit 1
}
Write-Host "  Chaincode committed" -ForegroundColor Green

# Verify
Write-Host "`n  Verifying deployment..." -ForegroundColor Yellow
docker exec cli peer lifecycle chaincode querycommitted --channelID $CHANNEL_NAME --name $CHAINCODE_NAME

# Test invoke
Write-Host "`n  Testing chaincode..." -ForegroundColor Yellow
docker exec cli peer chaincode query -C $CHANNEL_NAME -n $CHAINCODE_NAME -c '{"function":"org.hyperledger.fabric:GetMetadata","Args":[]}'

Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "  Chaincode Deployed Successfully!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "`nChaincode: $CHAINCODE_NAME v$CHAINCODE_VERSION (CCaaS)"
Write-Host "Channel: $CHANNEL_NAME"
Write-Host "Package ID: $PACKAGE_ID"
Write-Host "`nThe network is now ready for use!"
Write-Host ""

# Cleanup temp
Remove-Item -Recurse -Force $tempDir -ErrorAction SilentlyContinue
