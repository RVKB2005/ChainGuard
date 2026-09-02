import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query, getClient } from '../config/database.js';
import { authenticate, authorize, permissions } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validation.js';
import { blockchainService } from '../services/blockchain.service.js';
import { auditService } from '../services/audit.service.js';

const router = Router();

// Request custody transfer
router.post(
  '/request',
  authenticate,
  authorize(...permissions.canTransferCustody),
  validate(schemas.transferRequest),
  async (req: Request, res: Response) => {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');

      const { evidence_id, to_user_id, reason, notes } = req.body;

      // Verify evidence exists and user is current custodian
      const evidenceResult = await client.query(
        'SELECT * FROM evidence WHERE id = $1',
        [evidence_id]
      );

      if (evidenceResult.rows.length === 0) {
        return res.status(404).json({ error: 'Evidence not found' });
      }

      const evidence = evidenceResult.rows[0];

      // Check if user is current custodian or admin
      if (evidence.current_custodian_id !== req.user!.userId && req.user!.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Only current custodian can request transfer' });
      }

      // Verify target user exists
      const targetUserResult = await client.query(
        'SELECT id, name, role FROM users WHERE id = $1 AND is_active = true',
        [to_user_id]
      );

      if (targetUserResult.rows.length === 0) {
        return res.status(404).json({ error: 'Target user not found' });
      }

      // Check for pending transfers
      const pendingResult = await client.query(
        'SELECT id FROM custody_transfers WHERE evidence_id = $1 AND status = $2',
        [evidence_id, 'PENDING']
      );

      if (pendingResult.rows.length > 0) {
        return res.status(400).json({ error: 'A transfer request is already pending for this evidence' });
      }

      // Create transfer request
      const transferId = uuidv4();
      await client.query(`
        INSERT INTO custody_transfers (id, evidence_id, from_user_id, to_user_id, reason, notes, status)
        VALUES ($1, $2, $3, $4, $5, $6, 'PENDING')
      `, [transferId, evidence_id, req.user!.userId, to_user_id, reason, notes]);

      // Update evidence status
      await client.query(
        'UPDATE evidence SET status = $1 WHERE id = $2',
        ['IN_TRANSFER', evidence_id]
      );

      // Record on blockchain
      const blockchainResult = await blockchainService.recordCustodyEvent({
        evidenceId: evidence_id,
        eventType: 'CUSTODY_TRANSFER_REQUESTED',
        fromUserId: req.user!.userId,
        toUserId: to_user_id,
        timestamp: Date.now(),
        reason
      });

      // Create CoC event
      await client.query(`
        INSERT INTO coc_events (
          evidence_id, event_type, actor_user_id, from_user_id, to_user_id,
          reason, notes, ip_address, user_agent, blockchain_tx_hash, blockchain_block_number
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [
        evidence_id,
        'CUSTODY_TRANSFER_REQUESTED',
        req.user!.userId,
        req.user!.userId,
        to_user_id,
        reason,
        notes,
        req.ip,
        req.headers['user-agent'],
        blockchainResult.txHash,
        blockchainResult.blockNumber
      ]);

      await client.query('COMMIT');

      res.status(201).json({
        transfer_id: transferId,
        evidence_id,
        from_user_id: req.user!.userId,
        to_user_id,
        status: 'PENDING',
        blockchain_tx_hash: blockchainResult.txHash
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Transfer request error:', error);
      res.status(500).json({ error: 'Failed to create transfer request' });
    } finally {
      client.release();
    }
  }
);

// Get pending transfers for current user
router.get('/pending', authenticate, async (req: Request, res: Response) => {
  try {
    const result = await query(`
      SELECT 
        ct.*,
        e.evidence_number,
        e.description as evidence_description,
        e.evidence_type,
        fu.name as from_user_name,
        fu.role as from_user_role,
        tu.name as to_user_name,
        tu.role as to_user_role,
        c.case_number
      FROM custody_transfers ct
      JOIN evidence e ON ct.evidence_id = e.id
      JOIN users fu ON ct.from_user_id = fu.id
      JOIN users tu ON ct.to_user_id = tu.id
      JOIN cases c ON e.case_id = c.id
      WHERE ct.status = 'PENDING' AND (ct.to_user_id = $1 OR ct.from_user_id = $1)
      ORDER BY ct.requested_at DESC
    `, [req.user!.userId]);

    res.json(result.rows);
  } catch (error) {
    console.error('Get pending transfers error:', error);
    res.status(500).json({ error: 'Failed to fetch pending transfers' });
  }
});

// Get all transfers (with filters)
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { status, evidence_id, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    // Role-based filtering
    // Role-based filtering - Updated for proper collaboration
    const userRole = req.user!.role;
    if (userRole === 'CUSTODIAN') {
      // Custodians can see all transfers involving evidence they manage
      whereClause += ` AND (ct.from_user_id = $${paramIndex} OR ct.to_user_id = $${paramIndex} OR EXISTS (
        SELECT 1 FROM evidence e WHERE e.id = ct.evidence_id AND e.current_custodian_id = $${paramIndex}
      ))`;
      params.push(req.user!.userId);
      paramIndex++;
    } else if (userRole === 'INVESTIGATOR') {
      // Investigators can see transfers for cases they're assigned to
      whereClause += ` AND EXISTS (
        SELECT 1 FROM evidence e JOIN cases c ON e.case_id = c.id 
        WHERE e.id = ct.evidence_id AND (c.assigned_investigator = $${paramIndex} OR c.created_by = $${paramIndex})
      )`;
      params.push(req.user!.userId);
      paramIndex++;
    } else if (!permissions.canViewAllEvidence.includes(userRole)) {
      // Other roles can only see transfers they're directly involved in
      whereClause += ` AND (ct.from_user_id = $${paramIndex} OR ct.to_user_id = $${paramIndex})`;
      params.push(req.user!.userId);
      paramIndex++;
    }

    if (status) {
      whereClause += ` AND ct.status = $${paramIndex++}`;
      params.push(status);
    }

    if (evidence_id) {
      whereClause += ` AND ct.evidence_id = $${paramIndex++}`;
      params.push(evidence_id);
    }

    const result = await query(`
      SELECT 
        ct.*,
        e.evidence_number,
        e.description as evidence_description,
        fu.name as from_user_name,
        tu.name as to_user_name,
        c.case_number
      FROM custody_transfers ct
      JOIN evidence e ON ct.evidence_id = e.id
      JOIN users fu ON ct.from_user_id = fu.id
      JOIN users tu ON ct.to_user_id = tu.id
      JOIN cases c ON e.case_id = c.id
      ${whereClause}
      ORDER BY ct.requested_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, [...params, limit, offset]);

    const countResult = await query(`
      SELECT COUNT(*) as total FROM custody_transfers ct ${whereClause}
    `, params);

    res.json({
      transfers: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get transfers error:', error);
    res.status(500).json({ error: 'Failed to fetch transfers' });
  }
});

// Respond to transfer request (approve/reject)
router.post(
  '/:id/respond',
  authenticate,
  validate(schemas.transferResponse),
  async (req: Request, res: Response) => {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');

      const { id } = req.params;
      const { approved, notes } = req.body;

      // Get transfer request
      const transferResult = await client.query(
        'SELECT * FROM custody_transfers WHERE id = $1 AND status = $2',
        [id, 'PENDING']
      );

      if (transferResult.rows.length === 0) {
        return res.status(404).json({ error: 'Transfer request not found or already processed' });
      }

      const transfer = transferResult.rows[0];

      // Verify user is the target of the transfer or admin
      if (transfer.to_user_id !== req.user!.userId && req.user!.role !== 'ADMIN') {
        return res.status(403).json({ error: 'Only the target user can respond to this transfer' });
      }

      const newStatus = approved ? 'APPROVED' : 'REJECTED';
      const eventType = approved ? 'CUSTODY_TRANSFERRED' : 'CUSTODY_REJECTED';

      // Record on blockchain
      const blockchainResult = await blockchainService.recordCustodyEvent({
        evidenceId: transfer.evidence_id,
        eventType,
        fromUserId: transfer.from_user_id,
        toUserId: transfer.to_user_id,
        timestamp: Date.now(),
        reason: notes
      });

      // Update transfer status
      await client.query(`
        UPDATE custody_transfers 
        SET status = $1, responded_at = NOW(), notes = COALESCE(notes || ' | ', '') || $2, blockchain_tx_hash = $3
        WHERE id = $4
      `, [newStatus, notes || '', blockchainResult.txHash, id]);

      if (approved) {
        // Update evidence custodian
        await client.query(`
          UPDATE evidence 
          SET current_custodian_id = $1, status = 'IN_STORAGE', updated_at = NOW()
          WHERE id = $2
        `, [transfer.to_user_id, transfer.evidence_id]);

        // Mark transfer as completed
        await client.query(
          'UPDATE custody_transfers SET status = $1 WHERE id = $2',
          ['COMPLETED', id]
        );
      } else {
        // Revert evidence status
        await client.query(
          'UPDATE evidence SET status = $1 WHERE id = $2',
          ['IN_STORAGE', transfer.evidence_id]
        );
      }

      // Create CoC event
      await client.query(`
        INSERT INTO coc_events (
          evidence_id, event_type, actor_user_id, from_user_id, to_user_id,
          reason, notes, ip_address, user_agent, blockchain_tx_hash, blockchain_block_number
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      `, [
        transfer.evidence_id,
        eventType,
        req.user!.userId,
        transfer.from_user_id,
        transfer.to_user_id,
        approved ? 'Transfer approved' : 'Transfer rejected',
        notes,
        req.ip,
        req.headers['user-agent'],
        blockchainResult.txHash,
        blockchainResult.blockNumber
      ]);

      await client.query('COMMIT');

      res.json({
        transfer_id: id,
        status: approved ? 'COMPLETED' : 'REJECTED',
        blockchain_tx_hash: blockchainResult.txHash,
        blockchain_block_number: blockchainResult.blockNumber
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Transfer response error:', error);
      res.status(500).json({ error: 'Failed to process transfer response' });
    } finally {
      client.release();
    }
  }
);

// Get transfer statistics
router.get('/stats', authenticate, async (req: Request, res: Response) => {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'PENDING') as pending,
        COUNT(*) FILTER (WHERE status = 'COMPLETED' AND DATE(responded_at) = CURRENT_DATE) as approved_today,
        COUNT(*) FILTER (WHERE status = 'REJECTED' AND DATE(responded_at) = CURRENT_DATE) as rejected_today,
        COUNT(*) FILTER (WHERE status = 'COMPLETED') as total_completed
      FROM custody_transfers
      WHERE from_user_id = $1 OR to_user_id = $1
    `, [req.user!.userId]);

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get transfer stats error:', error);
    res.status(500).json({ error: 'Failed to fetch transfer statistics' });
  }
});

export default router;
