import { Router, Request, Response } from 'express';
import { authenticate, authorize, permissions } from '../middleware/auth.js';
import { getClient } from '../config/database.js';
import { AuditService } from '../services/audit.service.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const auditService = new AuditService();

// Request access to evidence
router.post('/request', authenticate, async (req: Request, res: Response) => {
  const { evidence_id, reason, justification } = req.body;
  const requester_id = req.user!.userId;
  
  if (!evidence_id || !reason) {
    return res.status(400).json({ error: 'Evidence ID and reason are required' });
  }

  const client = await getClient();
  
  try {
    await client.query('BEGIN');

    // Check if evidence exists and get current custodian
    const evidenceResult = await client.query(
      'SELECT id, current_custodian_id, uploader_id, status FROM evidence WHERE id = $1',
      [evidence_id]
    );

    if (evidenceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    const evidence = evidenceResult.rows[0];

    // Check if user is the uploader (automatic access)
    if (evidence.uploader_id === requester_id) {
      return res.status(400).json({ error: 'You already have access as the uploader' });
    }

    // Check if user already has active access
    const existingAccess = await client.query(
      'SELECT id FROM evidence_access_grants WHERE evidence_id = $1 AND user_id = $2 AND is_active = true',
      [evidence_id, requester_id]
    );

    if (existingAccess.rows.length > 0) {
      return res.status(400).json({ error: 'You already have access to this evidence' });
    }

    // Check if there's already a pending request
    const existingRequest = await client.query(
      'SELECT id FROM evidence_access_requests WHERE evidence_id = $1 AND requester_id = $2 AND status = $3',
      [evidence_id, requester_id, 'PENDING']
    );

    if (existingRequest.rows.length > 0) {
      return res.status(400).json({ error: 'You already have a pending request for this evidence' });
    }

    // Find the current custodian or any custodian if no current custodian
    let custodian_id = evidence.current_custodian_id;
    
    if (!custodian_id) {
      // Find any active custodian
      const custodianResult = await client.query(
        'SELECT id FROM users WHERE role = $1 AND is_active = true LIMIT 1',
        ['CUSTODIAN']
      );
      
      if (custodianResult.rows.length > 0) {
        custodian_id = custodianResult.rows[0].id;
      }
    }

    // Create access request
    const requestId = uuidv4();
    await client.query(
      `INSERT INTO evidence_access_requests 
       (id, evidence_id, requester_id, custodian_id, reason, justification, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [requestId, evidence_id, requester_id, custodian_id, reason, justification, 'PENDING']
    );

    await client.query('COMMIT');

    // Log the action
    await auditService.log({
      userId: requester_id,
      action: 'ACCESS_REQUESTED',
      resourceType: 'evidence',
      resourceId: evidence_id,
      details: { reason, justification, custodian_id }
    });

    res.status(201).json({
      message: 'Access request submitted successfully',
      request_id: requestId
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Access request error:', error);
    res.status(500).json({ error: 'Failed to submit access request' });
  } finally {
    client.release();
  }
});

// Get pending access requests (for custodians)
router.get('/pending', authenticate, authorize(...permissions.canAcceptEvidence), async (req: Request, res: Response) => {
  const custodian_id = req.user!.userId;
  
  const client = await getClient();
  
  try {
    const result = await client.query(
      `SELECT 
        ar.id,
        ar.evidence_id,
        ar.reason,
        ar.justification,
        ar.requested_at,
        e.evidence_number,
        e.description as evidence_description,
        e.evidence_type,
        u.name as requester_name,
        u.role as requester_role,
        c.case_number
      FROM evidence_access_requests ar
      JOIN evidence e ON ar.evidence_id = e.id
      JOIN users u ON ar.requester_id = u.id
      LEFT JOIN cases c ON e.case_id = c.id
      WHERE ar.custodian_id = $1 AND ar.status = 'PENDING'
      ORDER BY ar.requested_at DESC`,
      [custodian_id]
    );

    res.json({ requests: result.rows });
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({ error: 'Failed to fetch pending requests' });
  } finally {
    client.release();
  }
});

// Approve or deny access request
router.post('/:id/respond', authenticate, authorize(...permissions.canAcceptEvidence), async (req: Request, res: Response) => {
  const { id } = req.params;
  const { approved, response_notes } = req.body;
  const custodian_id = req.user!.userId;
  
  if (typeof approved !== 'boolean') {
    return res.status(400).json({ error: 'Approved status is required' });
  }

  const client = await getClient();
  
  try {
    await client.query('BEGIN');

    // Get the access request
    const requestResult = await client.query(
      'SELECT * FROM evidence_access_requests WHERE id = $1 AND custodian_id = $2 AND status = $3',
      [id, custodian_id, 'PENDING']
    );

    if (requestResult.rows.length === 0) {
      return res.status(404).json({ error: 'Access request not found or already processed' });
    }

    const request = requestResult.rows[0];
    const newStatus = approved ? 'APPROVED' : 'DENIED';

    // Update the request status
    await client.query(
      `UPDATE evidence_access_requests 
       SET status = $1, responded_at = CURRENT_TIMESTAMP, response_notes = $2 
       WHERE id = $3`,
      [newStatus, response_notes, id]
    );

    // If approved, create access grant
    if (approved) {
      const grantId = uuidv4();
      // Set expiration to 30 days from now
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);
      
      await client.query(
        `INSERT INTO evidence_access_grants 
         (id, evidence_id, user_id, granted_by, access_request_id, expires_at, is_active) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [grantId, request.evidence_id, request.requester_id, custodian_id, id, expiresAt, true]
      );
    }

    await client.query('COMMIT');

    // Log the action
    await auditService.log({
      userId: custodian_id,
      action: approved ? 'ACCESS_GRANTED' : 'ACCESS_DENIED',
      resourceType: 'evidence',
      resourceId: request.evidence_id,
      details: { 
        requester_id: request.requester_id, 
        response_notes,
        request_id: id
      }
    });

    res.json({
      message: `Access request ${approved ? 'approved' : 'denied'} successfully`,
      status: newStatus
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Respond to access request error:', error);
    res.status(500).json({ error: 'Failed to respond to access request' });
  } finally {
    client.release();
  }
});

// Get user's access requests
router.get('/my-requests', authenticate, async (req: Request, res: Response) => {
  const user_id = req.user!.userId;
  
  const client = await getClient();
  
  try {
    const result = await client.query(
      `SELECT 
        ar.id,
        ar.evidence_id,
        ar.reason,
        ar.justification,
        ar.status,
        ar.requested_at,
        ar.responded_at,
        ar.response_notes,
        e.evidence_number,
        e.description as evidence_description,
        e.evidence_type,
        c.case_number,
        custodian.name as custodian_name
      FROM evidence_access_requests ar
      JOIN evidence e ON ar.evidence_id = e.id
      LEFT JOIN cases c ON e.case_id = c.id
      LEFT JOIN users custodian ON ar.custodian_id = custodian.id
      WHERE ar.requester_id = $1
      ORDER BY ar.requested_at DESC`,
      [user_id]
    );

    res.json({ requests: result.rows });
  } catch (error) {
    console.error('Get my requests error:', error);
    res.status(500).json({ error: 'Failed to fetch your requests' });
  } finally {
    client.release();
  }
});

// Check if user has access to specific evidence
router.get('/check-access/:evidence_id', authenticate, async (req: Request, res: Response) => {
  const { evidence_id } = req.params;
  const user_id = req.user!.userId;
  
  const client = await getClient();
  
  try {
    // Check if user is uploader (automatic access)
    const uploaderCheck = await client.query(
      'SELECT id FROM evidence WHERE id = $1 AND uploader_id = $2',
      [evidence_id, user_id]
    );

    if (uploaderCheck.rows.length > 0) {
      return res.json({ 
        has_access: true, 
        access_type: 'uploader',
        message: 'Access granted as evidence uploader'
      });
    }

    // Check if user has granted access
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
      return res.json({ 
        has_access: true, 
        access_type: 'granted',
        granted_at: grant.granted_at,
        expires_at: grant.expires_at,
        reason: grant.reason,
        message: 'Access granted by custodian'
      });
    }

    // Check if there's a pending request
    const pendingCheck = await client.query(
      'SELECT id, requested_at FROM evidence_access_requests WHERE evidence_id = $1 AND requester_id = $2 AND status = $3',
      [evidence_id, user_id, 'PENDING']
    );

    if (pendingCheck.rows.length > 0) {
      return res.json({ 
        has_access: false, 
        access_type: 'pending',
        request_id: pendingCheck.rows[0].id,
        requested_at: pendingCheck.rows[0].requested_at,
        message: 'Access request pending approval'
      });
    }

    res.json({ 
      has_access: false, 
      access_type: 'none',
      message: 'No access to this evidence'
    });

  } catch (error) {
    console.error('Check access error:', error);
    res.status(500).json({ error: 'Failed to check access' });
  } finally {
    client.release();
  }
});

export default router;