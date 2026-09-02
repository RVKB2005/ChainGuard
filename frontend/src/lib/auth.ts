import { UserRole } from "@/types";

export const getRoleDisplayName = (role: UserRole): string => {
  const names: Record<UserRole, string> = {
    ADMIN: "System Administrator",
    UPLOADER: "Evidence Reporter",
    CUSTODIAN: "Evidence Custodian",
    INVESTIGATOR: "Case Supervisor",
    FORENSIC: "Forensic Analyst",
    PROSECUTOR: "Prosecutor",
    AUDITOR: "External Auditor",
  };
  return names[role];
};

export const getRolePermissions = (role: UserRole) => {
  // Strict RBAC implementation matching backend permissions
  // ADMIN has NO evidence access - only system management
  const permissions = {
    // Evidence Reporter (UPLOADER) - Police Officer / Field Investigator
    canUpload: ["UPLOADER"],
    canViewOwnUploads: ["UPLOADER"],
    
    // Evidence Custodian (CUSTODIAN) - Evidence Storage Officer
    canAccept: ["CUSTODIAN"],
    canTransfer: ["CUSTODIAN"],
    canManageEvidenceStorage: ["CUSTODIAN"],
    
    // Case Supervisor (INVESTIGATOR) - Senior Police Official
    canViewAllCaseEvidence: ["INVESTIGATOR"],
    canMonitorCustodyTimeline: ["INVESTIGATOR"],
    canAssignForensicAnalysis: ["INVESTIGATOR"],
    canManageCases: ["INVESTIGATOR"],
    
    // Forensic Analyst (FORENSIC) - Digital Forensics Expert
    canAnalyze: ["FORENSIC"],
    canAccessAssignedEvidence: ["FORENSIC"],
    canUploadForensicReports: ["FORENSIC"],
    
    // Prosecutor (PROSECUTOR) - Public Prosecutor / Legal Officer
    canVerify: ["PROSECUTOR"],
    canDownloadChainOfCustody: ["PROSECUTOR"],
    canGenerateCertificate: ["PROSECUTOR"],
    canViewAllEvidence: ["PROSECUTOR"],
    
    // External Auditor (AUDITOR) - Oversight Authority
    canAudit: ["AUDITOR"],
    canViewAuditLogs: ["AUDITOR"],
    canVerifyCompliance: ["AUDITOR"],
    canViewAllEvidenceReadOnly: ["AUDITOR"],
    
    // System Administrator (ADMIN) - Technical Admin (NO evidence access)
    canManageUsers: ["ADMIN"],
    canManageSystem: ["ADMIN"],
    
    // Combined permissions for UI elements
    canViewEvidence: ["UPLOADER", "CUSTODIAN", "INVESTIGATOR", "FORENSIC", "PROSECUTOR", "AUDITOR"],
    canViewCases: ["UPLOADER", "CUSTODIAN", "INVESTIGATOR", "FORENSIC", "PROSECUTOR", "AUDITOR"],
  };

  return {
    // Evidence actions
    canUpload: permissions.canUpload.includes(role),
    canViewOwnUploads: permissions.canViewOwnUploads.includes(role),
    canAccept: permissions.canAccept.includes(role),
    canTransfer: permissions.canTransfer.includes(role),
    canAnalyze: permissions.canAnalyze.includes(role),
    canVerify: permissions.canVerify.includes(role),
    canGenerateCertificate: permissions.canGenerateCertificate.includes(role),
    
    // System management
    canManageUsers: permissions.canManageUsers.includes(role),
    canManageSystem: permissions.canManageSystem.includes(role),
    canAudit: permissions.canAudit.includes(role),
    
    // Case management
    canManageCases: permissions.canManageCases.includes(role),
    canViewAllCaseEvidence: permissions.canViewAllCaseEvidence.includes(role),
    canAssignForensicAnalysis: permissions.canAssignForensicAnalysis.includes(role),
    
    // UI visibility
    canViewEvidence: permissions.canViewEvidence.includes(role),
    canViewCases: permissions.canViewCases.includes(role),
    canViewAllEvidence: permissions.canViewAllEvidence.includes(role) || permissions.canViewAllEvidenceReadOnly.includes(role),
    
    // Legacy compatibility
    canManageEvidenceStorage: permissions.canManageEvidenceStorage.includes(role),
  };
};
