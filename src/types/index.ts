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
  | "CUSTODY_TRANSFER_REQUESTED" 
  | "CUSTODY_TRANSFERRED" 
  | "ANALYSIS_UPLOADED" 
  | "ACCESS_LOGGED";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  agencyId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Case {
  id: string;
  caseNumber: string;
  title: string;
  description?: string;
  createdBy: string;
  createdAt: string;
}

export interface Evidence {
  id: string;
  caseId: string;
  uploaderId: string;
  evidenceType: EvidenceType;
  sourceMethod: string;
  collectedBy: string;
  collectedAt: string;
  location?: string;
  description: string;
  filePointer: string;
  fileHash: string;
  fileSize: number;
  mimeType: string;
  status: EvidenceStatus;
  currentCustodianId?: string;
  createdAt: string;
}

export interface CoCEvent {
  id: string;
  evidenceId: string;
  eventType: CoCEventType;
  actorUserId: string;
  actorName: string;
  fromUserId?: string;
  fromUserName?: string;
  toUserId?: string;
  toUserName?: string;
  reason?: string;
  notes?: string;
  blockchainTxHash?: string;
  blockchainBlockNumber?: number;
  occurredAt: string;
}

export interface Analysis {
  id: string;
  evidenceId: string;
  analystUserId: string;
  analystName: string;
  reportPointer: string;
  reportHash: string;
  toolsUsed: string;
  summary: string;
  createdAt: string;
}
