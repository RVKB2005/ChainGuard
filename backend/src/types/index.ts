// User Roles as per ChainGuard RBAC
export type UserRole = 
  | 'ADMIN'           // System Administrator
  | 'UPLOADER'        // Evidence Reporter (Police Officer / Field Investigator)
  | 'CUSTODIAN'       // Evidence Custodian (Evidence Storage Officer)
  | 'INVESTIGATOR'    // Case Supervisor (Senior Police Official)
  | 'FORENSIC'        // Forensic Analyst (Digital Forensics Expert)
  | 'PROSECUTOR'      // Prosecutor (Public Prosecutor / Legal Officer)
  | 'AUDITOR';        // External Auditor (Oversight Authority)

export type EvidenceType = 'VIDEO' | 'IMAGE' | 'AUDIO' | 'DOCUMENT' | 'OTHER';

export type EvidenceStatus = 
  | 'PENDING_ACCEPTANCE' 
  | 'IN_STORAGE' 
  | 'IN_TRANSFER' 
  | 'WITH_LAB' 
  | 'PRESENTED';

export type CoCEventType = 
  | 'EVIDENCE_REGISTERED' 
  | 'CUSTODY_ACCEPTED' 
  | 'CUSTODY_REJECTED'
  | 'CUSTODY_TRANSFER_REQUESTED' 
  | 'CUSTODY_TRANSFERRED' 
  | 'ANALYSIS_STARTED'
  | 'ANALYSIS_UPLOADED' 
  | 'CERTIFICATE_GENERATED'
  | 'EVIDENCE_ACCESSED'
  | 'EVIDENCE_DOWNLOADED'
  | 'EVIDENCE_VERIFIED';

export type TransferStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';

// Database Models
export interface User {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: UserRole;
  agency_id?: string;
  badge_number?: string;
  designation?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Case {
  id: string;
  case_number: string;
  fir_number?: string;
  title: string;
  description?: string;
  created_by: string;
  assigned_investigator?: string;
  status: 'OPEN' | 'CLOSED' | 'IN_COURT';
  created_at: Date;
  updated_at: Date;
}

export interface Evidence {
  id: string;
  evidence_number: string;
  case_id: string;
  uploader_id: string;
  evidence_type: EvidenceType;
  source_method: string;
  collected_by: string;
  collected_at: Date;
  location?: string;
  description: string;
  original_filename: string;
  ipfs_hash: string;
  file_hash: string;
  file_size: number;
  mime_type: string;
  status: EvidenceStatus;
  current_custodian_id?: string;
  blockchain_tx_hash?: string;
  blockchain_block_number?: number;
  created_at: Date;
  updated_at: Date;
}

export interface CoCEvent {
  id: string;
  evidence_id: string;
  event_type: CoCEventType;
  actor_user_id: string;
  from_user_id?: string;
  to_user_id?: string;
  reason?: string;
  notes?: string;
  ip_address?: string;
  user_agent?: string;
  blockchain_tx_hash?: string;
  blockchain_block_number?: number;
  occurred_at: Date;
}

export interface CustodyTransfer {
  id: string;
  evidence_id: string;
  from_user_id: string;
  to_user_id: string;
  reason: string;
  notes?: string;
  status: TransferStatus;
  requested_at: Date;
  responded_at?: Date;
  blockchain_tx_hash?: string;
}

export interface Analysis {
  id: string;
  evidence_id: string;
  analyst_user_id: string;
  report_ipfs_hash: string;
  report_file_hash: string;
  tools_used: string;
  methodology: string;
  findings: string;
  conclusion: string;
  blockchain_tx_hash?: string;
  created_at: Date;
}

export interface Certificate65B {
  id: string;
  evidence_id: string;
  generated_by: string;
  certificate_number: string;
  certifier_name: string;
  certifier_designation: string;
  organization: string;
  computer_details: string;
  period_of_operation: string;
  pdf_ipfs_hash: string;
  blockchain_tx_hash?: string;
  generated_at: Date;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: Date;
}

// API Request/Response Types
export interface AuthPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  agency_id?: string;
  badge_number?: string;
  designation?: string;
}

export interface EvidenceUploadRequest {
  case_id: string;
  evidence_type: EvidenceType;
  source_method: string;
  collected_by: string;
  collected_at: string;
  location?: string;
  description: string;
}

export interface TransferRequest {
  evidence_id: string;
  to_user_id: string;
  reason: string;
  notes?: string;
}

export interface AnalysisSubmitRequest {
  evidence_id: string;
  tools_used: string;
  methodology: string;
  findings: string;
  conclusion: string;
}

export interface Certificate65BRequest {
  evidence_id: string;
  certifier_name: string;
  certifier_designation: string;
  organization: string;
  computer_details: string;
  period_of_operation: string;
}

// Blockchain Types
export interface BlockchainEvidenceRecord {
  evidenceId: string;
  fileHash: string;
  ipfsHash: string;
  uploaderId: string;
  timestamp: number;
  metadata: {
    caseId: string;
    evidenceType: string;
    description: string;
    fileName?: string;
    fileType?: string;
    fileSize?: number;
    uploaderName?: string;
  };
}

export interface BlockchainCustodyEvent {
  evidenceId: string;
  eventType: CoCEventType | string;
  fromUserId?: string;
  fromUserName?: string;
  toUserId: string;
  toUserName?: string;
  timestamp: number;
  reason?: string;
}
