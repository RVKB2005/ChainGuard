import { Request, Response, NextFunction } from 'express';
import { getClient } from '../config/database.js';

// Middleware to check if user has access to specific evidence
export const checkEvidenceAccess = async (req: Request, res: Response, next: NextFunction) => {
  const evidence_id = req.params.id;
  const user_id = req.user!.userId;
  const user_role = req.user!.role;
  
  // ADMIN has no evidence access per RBAC
  if (user_role === 'ADMIN') {
    return res.status(403).json({ 
      error: 'Access denied',
      message: 'System administrators cannot access evidence data per security policy'
    });
  }

  const client = await getClient();
  
  try {
    // Get evidence details first
    const evidenceResult = await client.query(
      'SELECT uploader_id, current_custodian_id FROM evidence WHERE id = $1',
      [evidence_id]
    );

    if (evidenceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    const evidence = evidenceResult.rows[0];

    // Check if user is the uploader (automatic access)
    if (evidence.uploader_id === user_id) {
      req.evidenceAccess = { 
        hasAccess: true, 
        accessType: 'uploader',
        reason: 'Evidence uploader'
      };
      return next();
    }

    // CUSTODIAN has access to all evidence for custody management
    if (user_role === 'CUSTODIAN') {
      req.evidenceAccess = { 
        hasAccess: true, 
        accessType: 'custodian',
        reason: 'Evidence custodian'
      };
      return next();
    }

    // PROSECUTOR and AUDITOR have full access per RBAC
    if (user_role === 'PROSECUTOR' || user_role === 'AUDITOR') {
      req.evidenceAccess = { 
        hasAccess: true, 
        accessType: 'role_based',
        reason: `${user_role} role access`
      };
      return next();
    }

    // For other roles (INVESTIGATOR, FORENSIC), check granted access
    const accessCheck = await client.query(
      `SELECT ag.*, ar.reason 
       FROM evidence_access_grants ag
       LEFT JOIN evidence_access_requests ar ON ag.access_request_id = ar.id
       WHERE ag.evidence_id = $1 AND ag.user_id = $2 AND ag.is_active = true 
       AND (ag.expires_at IS NULL OR ag.expires_at > CURRENT_TIMESTAMP)`,
      [evidence_id, user_id]
    );

    if (accessCheck.rows.length > 0) {
      const grant = accessCheck.rows[0];
      req.evidenceAccess = { 
        hasAccess: true, 
        accessType: 'granted',
        reason: grant.reason || 'Access granted by custodian',
        grantedAt: grant.granted_at,
        expiresAt: grant.expires_at
      };
      return next();
    }

    // No access found
    return res.status(403).json({ 
      error: 'Access denied',
      message: 'You do not have access to this evidence. Please request access from the evidence custodian.',
      canRequestAccess: ['INVESTIGATOR', 'FORENSIC'].includes(user_role)
    });

  } catch (error) {
    console.error('Evidence access check error:', error);
    return res.status(500).json({ error: 'Failed to check evidence access' });
  } finally {
    client.release();
  }
};

// Helper function to check if user can view evidence list
export const getEvidenceListFilter = (user_id: string, user_role: string) => {
  // ADMIN has no evidence access
  if (user_role === 'ADMIN') {
    return { whereClause: 'WHERE 1=0', params: [] }; // No results
  }

  // CUSTODIAN, PROSECUTOR, AUDITOR see all evidence
  if (['CUSTODIAN', 'PROSECUTOR', 'AUDITOR'].includes(user_role)) {
    return { whereClause: '', params: [] };
  }

  // UPLOADER sees only their own evidence
  if (user_role === 'UPLOADER') {
    return { 
      whereClause: 'WHERE e.uploader_id = $1', 
      params: [user_id] 
    };
  }

  // INVESTIGATOR and FORENSIC see evidence they have access to
  if (['INVESTIGATOR', 'FORENSIC'].includes(user_role)) {
    return { 
      whereClause: `WHERE (
        e.uploader_id = $1 OR 
        EXISTS (
          SELECT 1 FROM evidence_access_grants ag 
          WHERE ag.evidence_id = e.id 
          AND ag.user_id = $1 
          AND ag.is_active = true 
          AND (ag.expires_at IS NULL OR ag.expires_at > CURRENT_TIMESTAMP)
        )
      )`, 
      params: [user_id] 
    };
  }

  // Default: no access
  return { whereClause: 'WHERE 1=0', params: [] };
};

// Extend Request interface
declare global {
  namespace Express {
    interface Request {
      evidenceAccess?: {
        hasAccess: boolean;
        accessType: 'uploader' | 'custodian' | 'role_based' | 'granted';
        reason: string;
        grantedAt?: string;
        expiresAt?: string;
      };
    }
  }
}