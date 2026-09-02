export type UserRole = 
  | "ADMIN" 
  | "UPLOADER" 
  | "CUSTODIAN" 
  | "INVESTIGATOR" 
  | "FORENSIC" 
  | "PROSECUTOR" 
  | "AUDITOR";

export type EvidenceType = "VIDEO" | "IMAGE" | "AUDIO" | "DOCUMENT" | "OTHER";

export type EvidenceStatus = 
  | "PENDING_ACCEPTANCE" 
  | "IN_STORAGE" 
  | "IN_TRANSFER" 
  | "WITH_LAB" 
  | "PRESENTED";

export type CoCEventType = 
  | "EVIDENCE_REGISTERED" 
  | "CUSTODY_ACCEPTED" 
  | "CUSTODY_REJECTED"
  | "CUSTODY_TRANSFER_REQUESTED" 
  | "CUSTODY_TRANSFERRED" 
  | "ANALYSIS_STARTED"
  | "ANALYSIS_UPLOADED" 
  | "CERTIFICATE_GENERATED"
  | "EVIDENCE_ACCESSED"
  | "EVIDENCE_DOWNLOADED"
  | "EVIDENCE_VERIFIED";

export type TransferStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agency_id?: string;
  badge_number?: string;
  designation?: string;
  is_active: boolean;
  created_at: string;
}

export interface Case {
  id: string;
  case_number: string;
  fir_number?: string;
  title: string;
  description?: string;
  created_by: string;
  assigned_investigator?: string;
  status: "OPEN" | "CLOSED" | "IN_COURT";
  created_at: string;
}

export interface Evidence {
  id: string;
  evidence_number: string;
  case_id: string;
  uploader_id: string;
  evidence_type: EvidenceType;
  source_method: string;
  collected_by: string;
  collected_at: string;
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
  created_at: string;
  // Joined fields
  case_number?: string;
  case_title?: string;
  uploader_name?: string;
  custodian_name?: string;
}

export interface CoCEvent {
  id: string;
  evidence_id: string;
  event_type: CoCEventType;
  actor_user_id: string;
  actor_name?: string;
  actor_role?: string;
  from_user_id?: string;
  from_user_name?: string;
  to_user_id?: string;
  to_user_name?: string;
  reason?: string;
  notes?: string;
  blockchain_tx_hash?: string;
  blockchain_block_number?: number;
  occurred_at: string;
}

export interface CustodyTransfer {
  id: string;
  evidence_id: string;
  from_user_id: string;
  to_user_id: string;
  reason: string;
  notes?: string;
  status: TransferStatus;
  requested_at: string;
  responded_at?: string;
  blockchain_tx_hash?: string;
  // Joined fields
  evidence_number?: string;
  evidence_description?: string;
  from_user_name?: string;
  to_user_name?: string;
  case_number?: string;
}

export interface Analysis {
  id: string;
  evidence_id: string;
  analyst_user_id: string;
  analyst_name?: string;
  report_ipfs_hash: string;
  report_file_hash: string;
  tools_used: string;
  methodology: string;
  findings: string;
  conclusion: string;
  blockchain_tx_hash?: string;
  created_at: string;
  report_url?: string;
}

export interface Certificate65B {
  id: string;
  evidence_id: string;
  generated_by: string;
  generated_by_name?: string;
  certificate_number: string;
  certifier_name: string;
  certifier_designation: string;
  organization: string;
  computer_details: string;
  period_of_operation: string;
  pdf_ipfs_hash: string;
  blockchain_tx_hash?: string;
  generated_at: string;
  download_url?: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  user_role?: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}
