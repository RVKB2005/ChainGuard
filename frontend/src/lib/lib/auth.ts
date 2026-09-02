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
  const permissions = {
    canUpload: ["ADMIN", "UPLOADER", "CUSTODIAN", "INVESTIGATOR", "FORENSIC"],
    canAccept: ["ADMIN", "CUSTODIAN"],
    canTransfer: ["ADMIN", "CUSTODIAN", "INVESTIGATOR"],
    canAnalyze: ["ADMIN", "FORENSIC"],
    canVerify: ["ADMIN", "PROSECUTOR", "AUDITOR"],
    canManageUsers: ["ADMIN"],
    canAudit: ["ADMIN", "AUDITOR"],
  };

  return {
    canUpload: permissions.canUpload.includes(role),
    canAccept: permissions.canAccept.includes(role),
    canTransfer: permissions.canTransfer.includes(role),
    canAnalyze: permissions.canAnalyze.includes(role),
    canVerify: permissions.canVerify.includes(role),
    canManageUsers: permissions.canManageUsers.includes(role),
    canAudit: permissions.canAudit.includes(role),
  };
};
