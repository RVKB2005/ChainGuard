package main

import (
	"encoding/json"
	"fmt"
	"os"
	"time"

	"github.com/hyperledger/fabric-chaincode-go/shim"
	"github.com/hyperledger/fabric-contract-api-go/contractapi"
)

// EvidenceContract provides functions for managing digital evidence
type EvidenceContract struct {
	contractapi.Contract
}

// Evidence represents a digital evidence record
type Evidence struct {
	EvidenceID      string            `json:"evidenceId"`
	FileHash        string            `json:"fileHash"`
	IPFSHash        string            `json:"ipfsHash"`
	FileName        string            `json:"fileName"`
	FileType        string            `json:"fileType"`
	FileSize        int64             `json:"fileSize"`
	CaseID          string            `json:"caseId"`
	Description     string            `json:"description"`
	UploaderID      string            `json:"uploaderId"`
	UploaderName    string            `json:"uploaderName"`
	CurrentCustodian string           `json:"currentCustodian"`
	Status          string            `json:"status"`
	CreatedAt       string            `json:"createdAt"`
	UpdatedAt       string            `json:"updatedAt"`
	Metadata        map[string]string `json:"metadata"`
}

// CustodyEvent represents a chain of custody transfer event
type CustodyEvent struct {
	EventID     string `json:"eventId"`
	EvidenceID  string `json:"evidenceId"`
	EventType   string `json:"eventType"`
	FromUserID  string `json:"fromUserId"`
	FromUserName string `json:"fromUserName"`
	ToUserID    string `json:"toUserId"`
	ToUserName  string `json:"toUserName"`
	Reason      string `json:"reason"`
	Timestamp   string `json:"timestamp"`
	TxID        string `json:"txId"`
}

// AccessLog represents an evidence access record
type AccessLog struct {
	LogID       string `json:"logId"`
	EvidenceID  string `json:"evidenceId"`
	UserID      string `json:"userId"`
	UserName    string `json:"userName"`
	UserRole    string `json:"userRole"`
	Action      string `json:"action"`
	IPAddress   string `json:"ipAddress"`
	Timestamp   string `json:"timestamp"`
	TxID        string `json:"txId"`
}

// AnalysisRecord represents a forensic analysis submission
type AnalysisRecord struct {
	AnalysisID    string `json:"analysisId"`
	EvidenceID    string `json:"evidenceId"`
	AnalystID     string `json:"analystId"`
	AnalystName   string `json:"analystName"`
	ReportHash    string `json:"reportHash"`
	ReportIPFSHash string `json:"reportIpfsHash"`
	Findings      string `json:"findings"`
	Timestamp     string `json:"timestamp"`
	TxID          string `json:"txId"`
}

// Certificate65B represents a Section 65B certificate record
type Certificate65B struct {
	CertificateID     string `json:"certificateId"`
	CertificateNumber string `json:"certificateNumber"`
	EvidenceID        string `json:"evidenceId"`
	GeneratedBy       string `json:"generatedBy"`
	GeneratorName     string `json:"generatorName"`
	PDFIPFSHash       string `json:"pdfIpfsHash"`
	PDFHash           string `json:"pdfHash"`
	Timestamp         string `json:"timestamp"`
	TxID              string `json:"txId"`
}


// RegisterEvidence creates a new evidence record on the blockchain
func (c *EvidenceContract) RegisterEvidence(ctx contractapi.TransactionContextInterface,
	evidenceID, fileHash, ipfsHash, fileName, fileType string, fileSize int64,
	caseID, description, uploaderID, uploaderName string, metadataJSON string) (*Evidence, error) {

	// Check if evidence already exists
	existing, err := ctx.GetStub().GetState(evidenceID)
	if err != nil {
		return nil, fmt.Errorf("failed to read evidence: %v", err)
	}
	if existing != nil {
		return nil, fmt.Errorf("evidence %s already exists", evidenceID)
	}

	// Parse metadata
	var metadata map[string]string
	if metadataJSON != "" {
		if err := json.Unmarshal([]byte(metadataJSON), &metadata); err != nil {
			metadata = make(map[string]string)
		}
	} else {
		metadata = make(map[string]string)
	}

	timestamp := time.Now().UTC().Format(time.RFC3339)

	evidence := Evidence{
		EvidenceID:       evidenceID,
		FileHash:         fileHash,
		IPFSHash:         ipfsHash,
		FileName:         fileName,
		FileType:         fileType,
		FileSize:         fileSize,
		CaseID:           caseID,
		Description:      description,
		UploaderID:       uploaderID,
		UploaderName:     uploaderName,
		CurrentCustodian: uploaderID,
		Status:           "PENDING",
		CreatedAt:        timestamp,
		UpdatedAt:        timestamp,
		Metadata:         metadata,
	}

	evidenceJSON, err := json.Marshal(evidence)
	if err != nil {
		return nil, fmt.Errorf("failed to marshal evidence: %v", err)
	}

	if err := ctx.GetStub().PutState(evidenceID, evidenceJSON); err != nil {
		return nil, fmt.Errorf("failed to put evidence: %v", err)
	}

	// Record initial custody event
	custodyEvent := CustodyEvent{
		EventID:      fmt.Sprintf("CE-%s-%d", evidenceID, time.Now().UnixNano()),
		EvidenceID:   evidenceID,
		EventType:    "REGISTERED",
		FromUserID:   "",
		FromUserName: "",
		ToUserID:     uploaderID,
		ToUserName:   uploaderName,
		Reason:       "Initial evidence registration",
		Timestamp:    timestamp,
		TxID:         ctx.GetStub().GetTxID(),
	}

	custodyKey := fmt.Sprintf("CUSTODY_%s_%s", evidenceID, custodyEvent.EventID)
	custodyJSON, _ := json.Marshal(custodyEvent)
	ctx.GetStub().PutState(custodyKey, custodyJSON)

	// Emit event
	ctx.GetStub().SetEvent("EvidenceRegistered", evidenceJSON)

	return &evidence, nil
}

// TransferCustody transfers evidence custody from one user to another
func (c *EvidenceContract) TransferCustody(ctx contractapi.TransactionContextInterface,
	evidenceID, fromUserID, fromUserName, toUserID, toUserName, reason string) (*CustodyEvent, error) {

	// Get existing evidence
	evidenceJSON, err := ctx.GetStub().GetState(evidenceID)
	if err != nil {
		return nil, fmt.Errorf("failed to read evidence: %v", err)
	}
	if evidenceJSON == nil {
		return nil, fmt.Errorf("evidence %s does not exist", evidenceID)
	}

	var evidence Evidence
	if err := json.Unmarshal(evidenceJSON, &evidence); err != nil {
		return nil, fmt.Errorf("failed to unmarshal evidence: %v", err)
	}

	// Verify current custodian
	if evidence.CurrentCustodian != fromUserID {
		return nil, fmt.Errorf("user %s is not the current custodian", fromUserID)
	}

	timestamp := time.Now().UTC().Format(time.RFC3339)

	// Update evidence
	evidence.CurrentCustodian = toUserID
	evidence.UpdatedAt = timestamp

	updatedJSON, _ := json.Marshal(evidence)
	ctx.GetStub().PutState(evidenceID, updatedJSON)

	// Create custody event
	custodyEvent := CustodyEvent{
		EventID:      fmt.Sprintf("CE-%s-%d", evidenceID, time.Now().UnixNano()),
		EvidenceID:   evidenceID,
		EventType:    "TRANSFERRED",
		FromUserID:   fromUserID,
		FromUserName: fromUserName,
		ToUserID:     toUserID,
		ToUserName:   toUserName,
		Reason:       reason,
		Timestamp:    timestamp,
		TxID:         ctx.GetStub().GetTxID(),
	}

	custodyKey := fmt.Sprintf("CUSTODY_%s_%s", evidenceID, custodyEvent.EventID)
	custodyJSON, _ := json.Marshal(custodyEvent)
	ctx.GetStub().PutState(custodyKey, custodyJSON)

	// Emit event
	ctx.GetStub().SetEvent("CustodyTransferred", custodyJSON)

	return &custodyEvent, nil
}

// AcceptEvidence marks evidence as accepted by custodian
func (c *EvidenceContract) AcceptEvidence(ctx contractapi.TransactionContextInterface,
	evidenceID, custodianID, custodianName string) (*CustodyEvent, error) {

	evidenceJSON, err := ctx.GetStub().GetState(evidenceID)
	if err != nil || evidenceJSON == nil {
		return nil, fmt.Errorf("evidence %s not found", evidenceID)
	}

	var evidence Evidence
	json.Unmarshal(evidenceJSON, &evidence)

	timestamp := time.Now().UTC().Format(time.RFC3339)
	evidence.Status = "ACCEPTED"
	evidence.UpdatedAt = timestamp

	updatedJSON, _ := json.Marshal(evidence)
	ctx.GetStub().PutState(evidenceID, updatedJSON)

	custodyEvent := CustodyEvent{
		EventID:      fmt.Sprintf("CE-%s-%d", evidenceID, time.Now().UnixNano()),
		EvidenceID:   evidenceID,
		EventType:    "ACCEPTED",
		FromUserID:   "",
		FromUserName: "",
		ToUserID:     custodianID,
		ToUserName:   custodianName,
		Reason:       "Evidence accepted into custody",
		Timestamp:    timestamp,
		TxID:         ctx.GetStub().GetTxID(),
	}

	custodyKey := fmt.Sprintf("CUSTODY_%s_%s", evidenceID, custodyEvent.EventID)
	custodyJSON, _ := json.Marshal(custodyEvent)
	ctx.GetStub().PutState(custodyKey, custodyJSON)

	ctx.GetStub().SetEvent("EvidenceAccepted", custodyJSON)
	return &custodyEvent, nil
}


// RecordAccess logs an evidence access event
func (c *EvidenceContract) RecordAccess(ctx contractapi.TransactionContextInterface,
	evidenceID, userID, userName, userRole, action, ipAddress string) (*AccessLog, error) {

	// Verify evidence exists
	evidenceJSON, err := ctx.GetStub().GetState(evidenceID)
	if err != nil || evidenceJSON == nil {
		return nil, fmt.Errorf("evidence %s not found", evidenceID)
	}

	timestamp := time.Now().UTC().Format(time.RFC3339)

	accessLog := AccessLog{
		LogID:      fmt.Sprintf("AL-%s-%d", evidenceID, time.Now().UnixNano()),
		EvidenceID: evidenceID,
		UserID:     userID,
		UserName:   userName,
		UserRole:   userRole,
		Action:     action,
		IPAddress:  ipAddress,
		Timestamp:  timestamp,
		TxID:       ctx.GetStub().GetTxID(),
	}

	accessKey := fmt.Sprintf("ACCESS_%s_%s", evidenceID, accessLog.LogID)
	accessJSON, _ := json.Marshal(accessLog)
	ctx.GetStub().PutState(accessKey, accessJSON)

	ctx.GetStub().SetEvent("AccessRecorded", accessJSON)
	return &accessLog, nil
}

// RecordAnalysis records a forensic analysis submission
func (c *EvidenceContract) RecordAnalysis(ctx contractapi.TransactionContextInterface,
	analysisID, evidenceID, analystID, analystName, reportHash, reportIPFSHash, findings string) (*AnalysisRecord, error) {

	// Verify evidence exists
	evidenceJSON, err := ctx.GetStub().GetState(evidenceID)
	if err != nil || evidenceJSON == nil {
		return nil, fmt.Errorf("evidence %s not found", evidenceID)
	}

	timestamp := time.Now().UTC().Format(time.RFC3339)

	analysis := AnalysisRecord{
		AnalysisID:     analysisID,
		EvidenceID:     evidenceID,
		AnalystID:      analystID,
		AnalystName:    analystName,
		ReportHash:     reportHash,
		ReportIPFSHash: reportIPFSHash,
		Findings:       findings,
		Timestamp:      timestamp,
		TxID:           ctx.GetStub().GetTxID(),
	}

	analysisKey := fmt.Sprintf("ANALYSIS_%s_%s", evidenceID, analysisID)
	analysisJSON, _ := json.Marshal(analysis)
	ctx.GetStub().PutState(analysisKey, analysisJSON)

	// Update evidence status
	var evidence Evidence
	json.Unmarshal(evidenceJSON, &evidence)
	evidence.Status = "ANALYZED"
	evidence.UpdatedAt = timestamp
	updatedJSON, _ := json.Marshal(evidence)
	ctx.GetStub().PutState(evidenceID, updatedJSON)

	ctx.GetStub().SetEvent("AnalysisRecorded", analysisJSON)
	return &analysis, nil
}

// RecordCertificate records a Section 65B certificate generation
func (c *EvidenceContract) RecordCertificate(ctx contractapi.TransactionContextInterface,
	certificateID, certificateNumber, evidenceID, generatedBy, generatorName, pdfIPFSHash, pdfHash string) (*Certificate65B, error) {

	// Verify evidence exists
	evidenceJSON, err := ctx.GetStub().GetState(evidenceID)
	if err != nil || evidenceJSON == nil {
		return nil, fmt.Errorf("evidence %s not found", evidenceID)
	}

	timestamp := time.Now().UTC().Format(time.RFC3339)

	certificate := Certificate65B{
		CertificateID:     certificateID,
		CertificateNumber: certificateNumber,
		EvidenceID:        evidenceID,
		GeneratedBy:       generatedBy,
		GeneratorName:     generatorName,
		PDFIPFSHash:       pdfIPFSHash,
		PDFHash:           pdfHash,
		Timestamp:         timestamp,
		TxID:              ctx.GetStub().GetTxID(),
	}

	certKey := fmt.Sprintf("CERT_%s_%s", evidenceID, certificateID)
	certJSON, _ := json.Marshal(certificate)
	ctx.GetStub().PutState(certKey, certJSON)

	// Update evidence status
	var evidence Evidence
	json.Unmarshal(evidenceJSON, &evidence)
	evidence.Status = "CERTIFIED"
	evidence.UpdatedAt = timestamp
	updatedJSON, _ := json.Marshal(evidence)
	ctx.GetStub().PutState(evidenceID, updatedJSON)

	ctx.GetStub().SetEvent("CertificateGenerated", certJSON)
	return &certificate, nil
}

// GetEvidence retrieves evidence by ID
func (c *EvidenceContract) GetEvidence(ctx contractapi.TransactionContextInterface, evidenceID string) (*Evidence, error) {
	evidenceJSON, err := ctx.GetStub().GetState(evidenceID)
	if err != nil {
		return nil, fmt.Errorf("failed to read evidence: %v", err)
	}
	if evidenceJSON == nil {
		return nil, fmt.Errorf("evidence %s does not exist", evidenceID)
	}

	var evidence Evidence
	if err := json.Unmarshal(evidenceJSON, &evidence); err != nil {
		return nil, fmt.Errorf("failed to unmarshal evidence: %v", err)
	}

	return &evidence, nil
}

// GetEvidenceHistory retrieves the complete history of an evidence item
func (c *EvidenceContract) GetEvidenceHistory(ctx contractapi.TransactionContextInterface, evidenceID string) (string, error) {
	resultsIterator, err := ctx.GetStub().GetHistoryForKey(evidenceID)
	if err != nil {
		return "", fmt.Errorf("failed to get history: %v", err)
	}
	defer resultsIterator.Close()

	var history []map[string]interface{}
	for resultsIterator.HasNext() {
		response, err := resultsIterator.Next()
		if err != nil {
			return "", err
		}

		var evidence Evidence
		if len(response.Value) > 0 {
			json.Unmarshal(response.Value, &evidence)
		}

		record := map[string]interface{}{
			"txId":      response.TxId,
			"timestamp": time.Unix(response.Timestamp.Seconds, int64(response.Timestamp.Nanos)).Format(time.RFC3339),
			"isDelete":  response.IsDelete,
			"value":     evidence,
		}
		history = append(history, record)
	}

	historyJSON, _ := json.Marshal(history)
	return string(historyJSON), nil
}


// GetCustodyChain retrieves all custody events for an evidence item
func (c *EvidenceContract) GetCustodyChain(ctx contractapi.TransactionContextInterface, evidenceID string) (string, error) {
	queryString := fmt.Sprintf(`{"selector":{"evidenceId":"%s"}}`, evidenceID)
	
	// Use composite key range query for custody events
	startKey := fmt.Sprintf("CUSTODY_%s_", evidenceID)
	endKey := fmt.Sprintf("CUSTODY_%s_~", evidenceID)
	
	resultsIterator, err := ctx.GetStub().GetStateByRange(startKey, endKey)
	if err != nil {
		return "", fmt.Errorf("failed to get custody chain: %v", err)
	}
	defer resultsIterator.Close()

	var events []CustodyEvent
	for resultsIterator.HasNext() {
		response, err := resultsIterator.Next()
		if err != nil {
			return "", err
		}

		var event CustodyEvent
		json.Unmarshal(response.Value, &event)
		events = append(events, event)
	}

	// Suppress unused variable warning
	_ = queryString

	eventsJSON, _ := json.Marshal(events)
	return string(eventsJSON), nil
}

// GetAccessLogs retrieves all access logs for an evidence item
func (c *EvidenceContract) GetAccessLogs(ctx contractapi.TransactionContextInterface, evidenceID string) (string, error) {
	startKey := fmt.Sprintf("ACCESS_%s_", evidenceID)
	endKey := fmt.Sprintf("ACCESS_%s_~", evidenceID)
	
	resultsIterator, err := ctx.GetStub().GetStateByRange(startKey, endKey)
	if err != nil {
		return "", fmt.Errorf("failed to get access logs: %v", err)
	}
	defer resultsIterator.Close()

	var logs []AccessLog
	for resultsIterator.HasNext() {
		response, err := resultsIterator.Next()
		if err != nil {
			return "", err
		}

		var log AccessLog
		json.Unmarshal(response.Value, &log)
		logs = append(logs, log)
	}

	logsJSON, _ := json.Marshal(logs)
	return string(logsJSON), nil
}

// GetAnalysisRecords retrieves all analysis records for an evidence item
func (c *EvidenceContract) GetAnalysisRecords(ctx contractapi.TransactionContextInterface, evidenceID string) (string, error) {
	startKey := fmt.Sprintf("ANALYSIS_%s_", evidenceID)
	endKey := fmt.Sprintf("ANALYSIS_%s_~", evidenceID)
	
	resultsIterator, err := ctx.GetStub().GetStateByRange(startKey, endKey)
	if err != nil {
		return "", fmt.Errorf("failed to get analysis records: %v", err)
	}
	defer resultsIterator.Close()

	var records []AnalysisRecord
	for resultsIterator.HasNext() {
		response, err := resultsIterator.Next()
		if err != nil {
			return "", err
		}

		var record AnalysisRecord
		json.Unmarshal(response.Value, &record)
		records = append(records, record)
	}

	recordsJSON, _ := json.Marshal(records)
	return string(recordsJSON), nil
}

// GetCertificates retrieves all 65B certificates for an evidence item
func (c *EvidenceContract) GetCertificates(ctx contractapi.TransactionContextInterface, evidenceID string) (string, error) {
	startKey := fmt.Sprintf("CERT_%s_", evidenceID)
	endKey := fmt.Sprintf("CERT_%s_~", evidenceID)
	
	resultsIterator, err := ctx.GetStub().GetStateByRange(startKey, endKey)
	if err != nil {
		return "", fmt.Errorf("failed to get certificates: %v", err)
	}
	defer resultsIterator.Close()

	var certs []Certificate65B
	for resultsIterator.HasNext() {
		response, err := resultsIterator.Next()
		if err != nil {
			return "", err
		}

		var cert Certificate65B
		json.Unmarshal(response.Value, &cert)
		certs = append(certs, cert)
	}

	certsJSON, _ := json.Marshal(certs)
	return string(certsJSON), nil
}

// VerifyEvidence verifies the integrity of evidence by comparing hashes
func (c *EvidenceContract) VerifyEvidence(ctx contractapi.TransactionContextInterface, evidenceID, providedHash string) (string, error) {
	evidenceJSON, err := ctx.GetStub().GetState(evidenceID)
	if err != nil || evidenceJSON == nil {
		return "", fmt.Errorf("evidence %s not found", evidenceID)
	}

	var evidence Evidence
	json.Unmarshal(evidenceJSON, &evidence)

	result := map[string]interface{}{
		"evidenceId":    evidenceID,
		"storedHash":    evidence.FileHash,
		"providedHash":  providedHash,
		"verified":      evidence.FileHash == providedHash,
		"ipfsHash":      evidence.IPFSHash,
		"status":        evidence.Status,
		"currentCustodian": evidence.CurrentCustodian,
		"createdAt":     evidence.CreatedAt,
	}

	resultJSON, _ := json.Marshal(result)
	return string(resultJSON), nil
}

// UpdateEvidenceStatus updates the status of evidence
func (c *EvidenceContract) UpdateEvidenceStatus(ctx contractapi.TransactionContextInterface,
	evidenceID, newStatus, updaterID, updaterName, reason string) (*Evidence, error) {

	evidenceJSON, err := ctx.GetStub().GetState(evidenceID)
	if err != nil || evidenceJSON == nil {
		return nil, fmt.Errorf("evidence %s not found", evidenceID)
	}

	var evidence Evidence
	json.Unmarshal(evidenceJSON, &evidence)

	timestamp := time.Now().UTC().Format(time.RFC3339)
	oldStatus := evidence.Status
	evidence.Status = newStatus
	evidence.UpdatedAt = timestamp

	updatedJSON, _ := json.Marshal(evidence)
	ctx.GetStub().PutState(evidenceID, updatedJSON)

	// Record status change as custody event
	custodyEvent := CustodyEvent{
		EventID:      fmt.Sprintf("CE-%s-%d", evidenceID, time.Now().UnixNano()),
		EvidenceID:   evidenceID,
		EventType:    fmt.Sprintf("STATUS_CHANGED_%s_TO_%s", oldStatus, newStatus),
		FromUserID:   "",
		FromUserName: "",
		ToUserID:     updaterID,
		ToUserName:   updaterName,
		Reason:       reason,
		Timestamp:    timestamp,
		TxID:         ctx.GetStub().GetTxID(),
	}

	custodyKey := fmt.Sprintf("CUSTODY_%s_%s", evidenceID, custodyEvent.EventID)
	custodyJSON, _ := json.Marshal(custodyEvent)
	ctx.GetStub().PutState(custodyKey, custodyJSON)

	ctx.GetStub().SetEvent("EvidenceStatusUpdated", updatedJSON)
	return &evidence, nil
}

func main() {
	// Check if running as external service (CCaaS)
	ccid := os.Getenv("CHAINCODE_ID")
	ccaddr := os.Getenv("CHAINCODE_SERVER_ADDRESS")

	chaincode, err := contractapi.NewChaincode(&EvidenceContract{})
	if err != nil {
		fmt.Printf("Error creating evidence chaincode: %v\n", err)
		return
	}

	if ccid != "" && ccaddr != "" {
		// Running as external chaincode service
		server := &shim.ChaincodeServer{
			CCID:    ccid,
			Address: ccaddr,
			CC:      chaincode,
			TLSProps: shim.TLSProperties{
				Disabled: true,
			},
		}
		fmt.Printf("Starting chaincode server at %s with CCID %s\n", ccaddr, ccid)
		if err := server.Start(); err != nil {
			fmt.Printf("Error starting chaincode server: %v\n", err)
		}
	} else {
		// Running in traditional mode
		if err := chaincode.Start(); err != nil {
			fmt.Printf("Error starting evidence chaincode: %v\n", err)
		}
	}
}
