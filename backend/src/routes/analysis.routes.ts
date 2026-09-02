import { Router, Request, Response } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { query, getClient } from '../config/database.js';
import { config } from '../config/index.js';
import { authenticate, authorize, permissions } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validation.js';
import { ipfsService } from '../services/ipfs.service.js';
import { blockchainService } from '../services/blockchain.service.js';
import { auditService } from '../services/audit.service.js';

const router = Router();

// Configure multer for report uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(config.upload.uploadDir, 'reports');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `report-${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit for reports
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and Word documents are allowed'));
    }
  }
});

// Submit forensic analysis
router.post(
  '/submit',
  authenticate,
  authorize(...permissions.canAnalyzeEvidence),
  upload.single('report'),
  async (req: Request, res: Response) => {
    const client = await getClient();
    
    try {
      await client.query('BEGIN');

      const { evidence_id, tools_used, methodology, findings, conclusion } = req.body;

      // Verify evidence exists and is assigned to analyst
      const evidenceResult = await client.query(`
        SELECT e.*, c.case_number 
        FROM evidence e
        JOIN cases c ON e.case_id = c.id
        WHERE e.id = $1
      `, [evidence_id]);

      if (evidenceResult.rows.length === 0) {
        return res.status(404).json({ error: 'Evidence not found' });
      }

      const evidence = evidenceResult.rows[0];

      // Check if evidence is with lab or user is admin
      if (evidence.status !== 'WITH_LAB' && req.user!.role !== 'ADMIN') {
        // Update status to WITH_LAB
        await client.query(
          'UPDATE evidence SET status = $1 WHERE id = $2',
          ['WITH_LAB', evidence_id]
        );
      }

      let reportIpfsHash = '';
      let reportFileHash = '';

      // Upload report to IPFS if provided
      if (req.file) {
        const fileBuffer = fs.readFileSync(req.file.path);
        reportFileHash = blockchainService.generateFileHash(fileBuffer);

        const ipfsResult = await ipfsService.uploadFile(req.file.path, {
          name: `Forensic Report - ${evidence.evidence_number}`,
          keyvalues: {
            type: 'forensic_report',
            evidenceId: evidence_id,
            analystId: req.user!.userId
          }
        });

        reportIpfsHash = ipfsResult.IpfsHash;

        // Clean up temp file
        fs.unlinkSync(req.file.path);
      } else {
        // Create report from text content
        const reportContent = {
          evidenceId: evidence_id,
          evidenceNumber: evidence.evidence_number,
          caseNumber: evidence.case_number,
          analyst: req.user!.name,
          toolsUsed: tools_used,
          methodology,
          findings,
          conclusion,
          generatedAt: new Date().toISOString()
        };

        const ipfsResult = await ipfsService.uploadJSON(reportContent, {
          name: `Forensic Report - ${evidence.evidence_number}`,
          keyvalues: {
            type: 'forensic_report',
            evidenceId: evidence_id,
            analystId: req.user!.userId
          }
        });

        reportIpfsHash = ipfsResult.IpfsHash;
        reportFileHash = blockchainService.generateFileHash(Buffer.from(JSON.stringify(reportContent)));
      }

      // Create analysis record
      const analysisId = uuidv4();

      // Record on blockchain
      const blockchainResult = await blockchainService.recordAnalysis({
        evidenceId: evidence_id,
        analysisId,
        analystId: req.user!.userId,
        reportHash: reportFileHash,
        reportIpfsHash
      });

      await client.query(`
        INSERT INTO analysis (
          id, evidence_id, analyst_user_id, report_ipfs_hash, report_file_hash,
          tools_used, methodology, findings, conclusion, blockchain_tx_hash
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `, [
        analysisId,
        evidence_id,
        req.user!.userId,
        reportIpfsHash,
        reportFileHash,
        tools_used,
        methodology,
        findings,
        conclusion,
        blockchainResult.txHash
      ]);

      // Create CoC event
      await client.query(`
        INSERT INTO coc_events (
          evidence_id, event_type, actor_user_id,
          notes, ip_address, user_agent, blockchain_tx_hash, blockchain_block_number
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        evidence_id,
        'ANALYSIS_UPLOADED',
        req.user!.userId,
        `Forensic analysis submitted. Tools: ${tools_used}`,
        req.ip,
        req.headers['user-agent'],
        blockchainResult.txHash,
        blockchainResult.blockNumber
      ]);

      await client.query('COMMIT');

      // Log audit
      await auditService.log({
        userId: req.user!.userId,
        action: 'ANALYSIS_SUBMITTED',
        resourceType: 'analysis',
        resourceId: analysisId,
        details: {
          evidenceId: evidence_id,
          reportHash: reportFileHash,
          txHash: blockchainResult.txHash
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });

      res.status(201).json({
        analysis_id: analysisId,
        evidence_id,
        report_ipfs_hash: reportIpfsHash,
        report_file_hash: reportFileHash,
        blockchain_tx_hash: blockchainResult.txHash,
        blockchain_block_number: blockchainResult.blockNumber
      });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Analysis submission error:', error);
      
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(500).json({ error: 'Failed to submit analysis' });
    } finally {
      client.release();
    }
  }
);

// Get analysis for evidence
router.get('/evidence/:evidenceId', authenticate, async (req: Request, res: Response) => {
  try {
    const { evidenceId } = req.params;

    const result = await query(`
      SELECT 
        a.*,
        u.name as analyst_name,
        u.designation as analyst_designation
      FROM analysis a
      JOIN users u ON a.analyst_user_id = u.id
      WHERE a.evidence_id = $1
      ORDER BY a.created_at DESC
    `, [evidenceId]);

    res.json(result.rows.map(row => ({
      ...row,
      report_url: ipfsService.getGatewayUrl(row.report_ipfs_hash)
    })));
  } catch (error) {
    console.error('Get analysis error:', error);
    res.status(500).json({ error: 'Failed to fetch analysis' });
  }
});

// Get single analysis
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query(`
      SELECT 
        a.*,
        u.name as analyst_name,
        u.designation as analyst_designation,
        e.evidence_number,
        c.case_number
      FROM analysis a
      JOIN users u ON a.analyst_user_id = u.id
      JOIN evidence e ON a.evidence_id = e.id
      JOIN cases c ON e.case_id = c.id
      WHERE a.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    res.json({
      ...result.rows[0],
      report_url: ipfsService.getGatewayUrl(result.rows[0].report_ipfs_hash)
    });
  } catch (error) {
    console.error('Get analysis detail error:', error);
    res.status(500).json({ error: 'Failed to fetch analysis details' });
  }
});

// Get all analysis (for forensic analysts)
router.get('/', authenticate, authorize(...permissions.canAnalyzeEvidence), async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = '';
    const params: any[] = [];

    // Non-admin forensic analysts only see their own analysis
    if (req.user!.role !== 'ADMIN') {
      whereClause = 'WHERE a.analyst_user_id = $1';
      params.push(req.user!.userId);
    }

    const result = await query(`
      SELECT 
        a.*,
        u.name as analyst_name,
        e.evidence_number,
        e.description as evidence_description,
        c.case_number
      FROM analysis a
      JOIN users u ON a.analyst_user_id = u.id
      JOIN evidence e ON a.evidence_id = e.id
      JOIN cases c ON e.case_id = c.id
      ${whereClause}
      ORDER BY a.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `, [...params, limit, offset]);

    const countResult = await query(`
      SELECT COUNT(*) as total FROM analysis a ${whereClause}
    `, params);

    res.json({
      analysis: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get all analysis error:', error);
    res.status(500).json({ error: 'Failed to fetch analysis list' });
  }
});

// Get assigned evidence for analysis
router.get('/assigned/evidence', authenticate, authorize(...permissions.canAnalyzeEvidence), async (req: Request, res: Response) => {
  try {
    // Get evidence that is WITH_LAB status or assigned to this analyst
    const result = await query(`
      SELECT 
        e.*,
        c.case_number,
        c.title as case_title,
        u.name as uploader_name,
        cu.name as custodian_name,
        (SELECT COUNT(*) FROM analysis WHERE evidence_id = e.id) as analysis_count
      FROM evidence e
      JOIN cases c ON e.case_id = c.id
      JOIN users u ON e.uploader_id = u.id
      LEFT JOIN users cu ON e.current_custodian_id = cu.id
      WHERE e.status = 'WITH_LAB'
      ORDER BY e.created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    console.error('Get assigned evidence error:', error);
    res.status(500).json({ error: 'Failed to fetch assigned evidence' });
  }
});

export default router;
