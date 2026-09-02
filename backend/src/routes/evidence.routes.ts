import { Router, Request, Response } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { query, getClient } from '../config/database.js';
import { config } from '../config/index.js';
import { authenticate, authorize, permissions } from '../middleware/auth.js';
import { checkEvidenceAccess, getEvidenceListFilter } from '../middleware/evidence-access.js';
import { validate, schemas } from '../middleware/validation.js';
import { ipfsService } from '../services/ipfs.service.js';
import { blockchainService } from '../services/blockchain.service.js';
import { auditService } from '../services/audit.service.js';

const router = Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = config.upload.uploadDir;
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxFileSize }
});

// Generate evidence number
const generateEvidenceNumber = (): string => {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `EV-${year}-${random}`;
};

// Upload evidence - Only Evidence Reporters (UPLOADER)
router.post(
  '/upload',
  authenticate,
  authorize(...permissions.canUploadEvidence),
  upload.single('file'),
  async (req: Request, res: Response) => {
    console.log('📤 Evidence upload request received');
    console.log('User:', req.user?.email);
    console.log('File:', req.file?.originalname);
    console.log('Body keys:', Object.keys(req.body));
    
    const client = await getClient();
    
    try {
      await client.query('BEGIN');
      console.log('🔄 Database transaction started');

      if (!req.file) {
        console.log('❌ No file uploaded');
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const { case_id, evidence_type, source_method, collected_by, collected_at, location, description } = req.body;
      console.log('📋 Form data received:', { case_id, evidence_type, description: description?.substring(0, 50) + '...' });

      // Validate case exists
      const caseResult = await client.query('SELECT id FROM cases WHERE id = $1', [case_id]);
      if (caseResult.rows.length === 0) {
        console.log('❌ Case not found:', case_id);
        return res.status(404).json({ error: 'Case not found' });
      }
      console.log('✅ Case validated');

      // Read file and calculate hash
      console.log('🔐 Calculating file hash...');
      const fileBuffer = fs.readFileSync(req.file.path);
      const fileHash = blockchainService.generateFileHash(fileBuffer);
      console.log('✅ File hash calculated:', fileHash.substring(0, 16) + '...');

      // Upload to IPFS
      console.log('📡 Uploading to IPFS...');
      const ipfsResult = await ipfsService.uploadFile(req.file.path, {
        name: req.file.originalname,
        keyvalues: {
          caseId: case_id,
          evidenceType: evidence_type,
          uploadedBy: req.user!.userId,
          fileHash
        }
      });
      console.log('✅ IPFS upload completed:', ipfsResult.IpfsHash);

      // Generate evidence number
      const evidenceNumber = generateEvidenceNumber();
      const evidenceId = uuidv4();
      console.log('🏷️ Generated evidence number:', evidenceNumber);

      // Record on blockchain
      console.log('⛓️ Recording on blockchain...');
      const blockchainResult = await blockchainService.recordEvidenceRegistration({
        evidenceId,
        fileHash,
        ipfsHash: ipfsResult.IpfsHash,
        uploaderId: req.user!.userId,
        timestamp: Date.now(),
        metadata: {
          caseId: case_id,
          evidenceType: evidence_type,
          description
        }
      });
      console.log('✅ Blockchain record completed:', blockchainResult.txHash.substring(0, 16) + '...');

      // Find an available custodian to automatically assign custody
      console.log('👮 Finding available custodian...');
      const custodianResult = await client.query(
        'SELECT id FROM users WHERE role = $1 AND is_active = true LIMIT 1',
        ['CUSTODIAN']
      );
      
      const custodian_id = custodianResult.rows.length > 0 ? custodianResult.rows[0].id : null;
      const evidenceStatus = custodian_id ? 'IN_STORAGE' : 'PENDING_ACCEPTANCE';
      console.log('✅ Custodian assigned:', custodian_id ? 'Yes' : 'No');

      // Insert evidence record with automatic custody
      console.log('💾 Inserting evidence record...');
      await client.query(`
        INSERT INTO evidence (
          id, evidence_number, case_id, uploader_id, evidence_type,
          source_method, collected_by, collected_at, location, description,
          original_filename, ipfs_hash, file_hash, file_size, mime_type,
          status, current_custodian_id, blockchain_tx_hash, blockchain_block_number
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      `, [
        evidenceId,
        evidenceNumber,
        case_id,
        req.user!.userId,
        evidence_type,
        source_method,
        collected_by,
        collected_at,
        location,
        description,
        req.file.originalname,
        ipfsResult.IpfsHash,
        fileHash,
        req.file.size,
        req.file.mimetype,
        evidenceStatus,
        custodian_id,
        blockchainResult.txHash,
        blockchainResult.blockNumber
      ]);
      console.log('✅ Evidence record inserted with status:', evidenceStatus);

      // Create chain of custody events
      console.log('📝 Creating CoC events...');
      
      // Evidence registration event
      await client.query(`
        INSERT INTO coc_events (
          evidence_id, event_type, actor_user_id, to_user_id,
          notes, ip_address, user_agent, blockchain_tx_hash, blockchain_block_number
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [
        evidenceId,
        'EVIDENCE_REGISTERED',
        req.user!.userId,
        req.user!.userId,
        `Evidence uploaded: ${req.file.originalname}`,
        req.ip,
        req.headers['user-agent'],
        blockchainResult.txHash,
        blockchainResult.blockNumber
      ]);

      // If custodian assigned, create custody acceptance event
      if (custodian_id) {
        await client.query(`
          INSERT INTO coc_events (
            evidence_id, event_type, actor_user_id, from_user_id, to_user_id,
            notes, ip_address, user_agent, blockchain_tx_hash, blockchain_block_number
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        `, [
          evidenceId,
          'CUSTODY_ACCEPTED',
          custodian_id,
          req.user!.userId,
          custodian_id,
          'Automatic custody acceptance upon upload',
          req.ip,
          req.headers['user-agent'],
          blockchainResult.txHash,
          blockchainResult.blockNumber
        ]);
      }
      
      console.log('✅ CoC events created');

      // Clean up temp file
      fs.unlinkSync(req.file.path);
      console.log('🧹 Temp file cleaned up');

      await client.query('COMMIT');
      console.log('✅ Database transaction committed');

      // Log audit
      await auditService.log({
        userId: req.user!.userId,
        action: 'EVIDENCE_UPLOADED',
        resourceType: 'evidence',
        resourceId: evidenceId,
        details: {
          evidenceNumber,
          caseId: case_id,
          fileHash,
          ipfsHash: ipfsResult.IpfsHash,
          txHash: blockchainResult.txHash
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });
      console.log('✅ Audit log created');

      const response = {
        id: evidenceId,
        evidence_number: evidenceNumber,
        file_hash: fileHash,
        ipfs_hash: ipfsResult.IpfsHash,
        blockchain_tx_hash: blockchainResult.txHash,
        blockchain_block_number: blockchainResult.blockNumber,
        status: evidenceStatus
      };
      
      console.log('🎉 Evidence upload completed successfully');
      res.status(201).json(response);
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Evidence upload error:', error);
      
      // Clean up temp file if exists
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(500).json({ error: 'Failed to upload evidence' });
    } finally {
      client.release();
    }
  }
);

// Get all evidence (with role-based filtering)
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { case_id, status, type, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    // Role-based access control
    const userRole = req.user!.role;
    if (userRole === 'UPLOADER') {
      // Evidence Reporter: Can only view their own uploads and status
      whereClause += ` AND e.uploader_id = $${paramIndex}`;
      params.push(req.user!.userId);
      paramIndex++;
    } else if (userRole === 'CUSTODIAN') {
      // Evidence Custodians can see all evidence that needs custody management
      whereClause += ` AND (e.status IN ('PENDING_ACCEPTANCE', 'IN_STORAGE', 'IN_TRANSFER') OR e.current_custodian_id = $${paramIndex})`;
      params.push(req.user!.userId);
      paramIndex++;
    } else if (userRole === 'INVESTIGATOR') {
      // Case Supervisors can see evidence in cases they're assigned to or created
      whereClause += ` AND EXISTS (
        SELECT 1 FROM cases c WHERE c.id = e.case_id AND 
        (c.assigned_investigator = $${paramIndex} OR c.created_by = $${paramIndex})
      )`;
      params.push(req.user!.userId);
      paramIndex++;
    } else if (userRole === 'FORENSIC') {
      // Forensic Analysts can see evidence assigned to them or available for analysis
      whereClause += ` AND (e.status IN ('IN_STORAGE', 'WITH_LAB') OR EXISTS (
        SELECT 1 FROM analysis a WHERE a.evidence_id = e.id AND a.analyst_user_id = $${paramIndex}
      ))`;
      params.push(req.user!.userId);
      paramIndex++;
    } else if (userRole === 'ADMIN') {
      // System Administrator: NO evidence access (only system management)
      whereClause += ` AND 1=0`; // Block all evidence access for admin
    } else if (!permissions.canViewAllEvidence.includes(userRole)) {
      // Fallback: Users can only see evidence they uploaded or are custodian of
      whereClause += ` AND (e.uploader_id = $${paramIndex} OR e.current_custodian_id = $${paramIndex})`;
      params.push(req.user!.userId);
      paramIndex++;
    }

    if (case_id) {
      whereClause += ` AND e.case_id = $${paramIndex++}`;
      params.push(case_id);
    }

    if (status) {
      whereClause += ` AND e.status = $${paramIndex++}`;
      params.push(status);
    }

    if (type) {
      whereClause += ` AND e.evidence_type = $${paramIndex++}`;
      params.push(type);
    }

    const result = await query(`
      SELECT 
        e.*,
        c.case_number,
        c.title as case_title,
        u.name as uploader_name,
        cu.name as custodian_name
      FROM evidence e
      JOIN cases c ON e.case_id = c.id
      JOIN users u ON e.uploader_id = u.id
      LEFT JOIN users cu ON e.current_custodian_id = cu.id
      ${whereClause}
      ORDER BY e.created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, [...params, limit, offset]);

    const countResult = await query(`
      SELECT COUNT(*) as total FROM evidence e ${whereClause}
    `, params);

    res.json({
      evidence: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get evidence error:', error);
    res.status(500).json({ error: 'Failed to fetch evidence' });
  }
});

// Get single evidence with full details
router.get('/:id', authenticate, checkEvidenceAccess, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(`
      SELECT 
        e.*,
        c.case_number,
        c.title as case_title,
        c.fir_number,
        u.name as uploader_name,
        u.email as uploader_email,
        u.designation as uploader_designation,
        cu.name as custodian_name,
        cu.email as custodian_email
      FROM evidence e
      JOIN cases c ON e.case_id = c.id
      JOIN users u ON e.uploader_id = u.id
      LEFT JOIN users cu ON e.current_custodian_id = cu.id
      WHERE e.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    // Get chain of custody events
    const cocEvents = await query(`
      SELECT 
        ce.*,
        au.name as actor_name,
        au.role as actor_role,
        fu.name as from_user_name,
        tu.name as to_user_name
      FROM coc_events ce
      JOIN users au ON ce.actor_user_id = au.id
      LEFT JOIN users fu ON ce.from_user_id = fu.id
      LEFT JOIN users tu ON ce.to_user_id = tu.id
      WHERE ce.evidence_id = $1
      ORDER BY ce.occurred_at ASC
    `, [id]);

    // Get analysis reports
    const analysis = await query(`
      SELECT a.*, u.name as analyst_name
      FROM analysis a
      JOIN users u ON a.analyst_user_id = u.id
      WHERE a.evidence_id = $1
      ORDER BY a.created_at DESC
    `, [id]);

    // Get 65B certificates
    const certificates = await query(`
      SELECT c.*, u.name as generated_by_name
      FROM certificates_65b c
      JOIN users u ON c.generated_by = u.id
      WHERE c.evidence_id = $1
      ORDER BY c.generated_at DESC
    `, [id]);

    // Log access
    await auditService.log({
      userId: req.user!.userId,
      action: 'EVIDENCE_ACCESSED',
      resourceType: 'evidence',
      resourceId: id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    // Record access on blockchain
    await blockchainService.recordCustodyEvent({
      evidenceId: id,
      eventType: 'EVIDENCE_ACCESSED',
      toUserId: req.user!.userId,
      timestamp: Date.now()
    });

    res.json({
      ...result.rows[0],
      chain_of_custody: cocEvents.rows,
      analysis: analysis.rows,
      certificates: certificates.rows,
      ipfs_url: ipfsService.getGatewayUrl(result.rows[0].ipfs_hash)
    });
  } catch (error) {
    console.error('Get evidence detail error:', error);
    res.status(500).json({ error: 'Failed to fetch evidence details' });
  }
});

// Verify evidence hash
router.get('/:id/verify', authenticate, checkEvidenceAccess, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query('SELECT file_hash, ipfs_hash FROM evidence WHERE id = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    const evidence = result.rows[0];

    // Verify against blockchain
    const verification = await blockchainService.verifyEvidenceHash(id, evidence.file_hash);

    // Log verification
    await auditService.log({
      userId: req.user!.userId,
      action: 'EVIDENCE_VERIFIED',
      resourceType: 'evidence',
      resourceId: id,
      details: { verified: verification.verified },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({
      evidence_id: id,
      current_hash: evidence.file_hash,
      ipfs_hash: evidence.ipfs_hash,
      ...verification
    });
  } catch (error) {
    console.error('Verify evidence error:', error);
    res.status(500).json({ error: 'Failed to verify evidence' });
  }
});

// Download evidence file
router.get('/:id/download', authenticate, checkEvidenceAccess, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(
      'SELECT ipfs_hash, original_filename, mime_type FROM evidence WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Evidence not found' });
    }

    const evidence = result.rows[0];

    // Log download
    await auditService.log({
      userId: req.user!.userId,
      action: 'EVIDENCE_DOWNLOADED',
      resourceType: 'evidence',
      resourceId: id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    // Record on blockchain
    await blockchainService.recordCustodyEvent({
      evidenceId: id,
      eventType: 'EVIDENCE_DOWNLOADED',
      toUserId: req.user!.userId,
      timestamp: Date.now()
    });

    // Get file from IPFS
    const fileBuffer = await ipfsService.getFile(evidence.ipfs_hash);

    res.setHeader('Content-Type', evidence.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${evidence.original_filename}"`);
    res.send(fileBuffer);
  } catch (error) {
    console.error('Download evidence error:', error);
    res.status(500).json({ error: 'Failed to download evidence' });
  }
});

// Accept evidence into custody
router.post('/:id/accept', authenticate, authorize(...permissions.canAcceptEvidence), async (req: Request, res: Response) => {
  const client = await getClient();
  
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { notes } = req.body;

    // Get evidence
    const evidenceResult = await client.query(
      'SELECT * FROM evidence WHERE id = $1 AND status = $2',
      [id, 'PENDING_ACCEPTANCE']
    );

    if (evidenceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Evidence not found or not pending acceptance' });
    }

    const evidence = evidenceResult.rows[0];

    // Record on blockchain
    const blockchainResult = await blockchainService.recordCustodyEvent({
      evidenceId: id,
      eventType: 'CUSTODY_ACCEPTED',
      fromUserId: evidence.uploader_id,
      toUserId: req.user!.userId,
      timestamp: Date.now(),
      reason: notes
    });

    // Update evidence
    await client.query(`
      UPDATE evidence 
      SET status = 'IN_STORAGE', current_custodian_id = $1, updated_at = NOW()
      WHERE id = $2
    `, [req.user!.userId, id]);

    // Create CoC event
    await client.query(`
      INSERT INTO coc_events (
        evidence_id, event_type, actor_user_id, from_user_id, to_user_id,
        notes, ip_address, user_agent, blockchain_tx_hash, blockchain_block_number
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    `, [
      id,
      'CUSTODY_ACCEPTED',
      req.user!.userId,
      evidence.uploader_id,
      req.user!.userId,
      notes,
      req.ip,
      req.headers['user-agent'],
      blockchainResult.txHash,
      blockchainResult.blockNumber
    ]);

    await client.query('COMMIT');

    res.json({
      message: 'Evidence accepted into custody',
      blockchain_tx_hash: blockchainResult.txHash,
      blockchain_block_number: blockchainResult.blockNumber
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Accept evidence error:', error);
    res.status(500).json({ error: 'Failed to accept evidence' });
  } finally {
    client.release();
  }
});

// Reject evidence
router.post('/:id/reject', authenticate, authorize(...permissions.canAcceptEvidence), async (req: Request, res: Response) => {
  const client = await getClient();
  
  try {
    await client.query('BEGIN');

    const { id } = req.params;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ error: 'Rejection reason is required' });
    }

    // Get evidence
    const evidenceResult = await client.query(
      'SELECT * FROM evidence WHERE id = $1 AND status = $2',
      [id, 'PENDING_ACCEPTANCE']
    );

    if (evidenceResult.rows.length === 0) {
      return res.status(404).json({ error: 'Evidence not found or not pending acceptance' });
    }

    const evidence = evidenceResult.rows[0];

    // Record on blockchain
    const blockchainResult = await blockchainService.recordCustodyEvent({
      evidenceId: id,
      eventType: 'CUSTODY_REJECTED',
      fromUserId: evidence.uploader_id,
      toUserId: req.user!.userId,
      timestamp: Date.now(),
      reason
    });

    // Create CoC event
    await client.query(`
      INSERT INTO coc_events (
        evidence_id, event_type, actor_user_id, from_user_id,
        reason, ip_address, user_agent, blockchain_tx_hash, blockchain_block_number
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    `, [
      id,
      'CUSTODY_REJECTED',
      req.user!.userId,
      evidence.uploader_id,
      reason,
      req.ip,
      req.headers['user-agent'],
      blockchainResult.txHash,
      blockchainResult.blockNumber
    ]);

    await client.query('COMMIT');

    res.json({
      message: 'Evidence rejected',
      blockchain_tx_hash: blockchainResult.txHash
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Reject evidence error:', error);
    res.status(500).json({ error: 'Failed to reject evidence' });
  } finally {
    client.release();
  }
});

export default router;
