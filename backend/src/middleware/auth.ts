import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { AuthPayload, UserRole } from '../types/index.js';

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwt.secret) as AuthPayload;
    
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Access denied',
        message: `This action requires one of the following roles: ${allowedRoles.join(', ')}`
      });
    }

    next();
  };
};

// Role-based permission checks - Updated to match ChainGuard RBAC specifications
export const permissions = {
  // Evidence Reporter (UPLOADER) - Police Officer / Field Investigator
  canUploadEvidence: ['UPLOADER'] as UserRole[],
  canViewOwnUploads: ['UPLOADER'] as UserRole[],
  
  // Evidence Custodian (CUSTODIAN) - Evidence Storage Officer
  canAcceptEvidence: ['CUSTODIAN'] as UserRole[],
  canTransferCustody: ['CUSTODIAN'] as UserRole[],
  canManageEvidenceStorage: ['CUSTODIAN'] as UserRole[],
  
  // Case Supervisor (INVESTIGATOR) - Senior Police Official
  canViewAllCaseEvidence: ['INVESTIGATOR'] as UserRole[],
  canMonitorCustodyTimeline: ['INVESTIGATOR'] as UserRole[],
  canAssignForensicAnalysis: ['INVESTIGATOR'] as UserRole[],
  
  // Forensic Analyst (FORENSIC) - Digital Forensics Expert
  canAnalyzeEvidence: ['FORENSIC'] as UserRole[],
  canAccessAssignedEvidence: ['FORENSIC'] as UserRole[],
  canUploadForensicReports: ['FORENSIC'] as UserRole[],
  
  // Prosecutor (PROSECUTOR) - Public Prosecutor / Legal Officer
  canVerifyEvidence: ['PROSECUTOR'] as UserRole[],
  canDownloadChainOfCustody: ['PROSECUTOR'] as UserRole[],
  canGenerateCertificate: ['PROSECUTOR'] as UserRole[],
  
  // External Auditor (AUDITOR) - Oversight Authority
  canAuditSystem: ['AUDITOR'] as UserRole[],
  canViewAuditLogs: ['AUDITOR'] as UserRole[],
  canVerifyCompliance: ['AUDITOR'] as UserRole[],
  
  // System Administrator (ADMIN) - Technical Admin (NO evidence handling)
  canManageUsers: ['ADMIN'] as UserRole[],
  canManageSystem: ['ADMIN'] as UserRole[],
  
  // Legacy permissions for backward compatibility
  canAudit: ['AUDITOR'] as UserRole[],
  
  // Combined permissions for specific actions
  canViewAllEvidence: ['INVESTIGATOR', 'PROSECUTOR', 'AUDITOR'] as UserRole[],
  canDownloadEvidence: ['INVESTIGATOR', 'FORENSIC', 'PROSECUTOR'] as UserRole[],
  canViewAnyCase: ['INVESTIGATOR', 'PROSECUTOR', 'AUDITOR'] as UserRole[],
};
