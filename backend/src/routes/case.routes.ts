import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database.js';
import { authenticate, authorize, permissions } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validation.js';
import { auditService } from '../services/audit.service.js';

const router = Router();

// Create new case
router.post(
  '/',
  authenticate,
  validate(schemas.createCase),
  async (req: Request, res: Response) => {
    try {
      const { case_number, fir_number, title, description, assigned_investigator } = req.body;

      // Check if case number already exists
      const existingCase = await query(
        'SELECT id FROM cases WHERE case_number = $1',
        [case_number]
      );

      if (existingCase.rows.length > 0) {
        return res.status(400).json({ error: 'Case number already exists' });
      }

      const caseId = uuidv4();

      await query(`
        INSERT INTO cases (id, case_number, fir_number, title, description, created_by, assigned_investigator)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [caseId, case_number, fir_number, title, description, req.user!.userId, assigned_investigator]);

      // Log audit
      await auditService.log({
        userId: req.user!.userId,
        action: 'CASE_CREATED',
        resourceType: 'case',
        resourceId: caseId,
        details: { case_number, title },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });

      res.status(201).json({
        id: caseId,
        case_number,
        fir_number,
        title,
        description,
        status: 'OPEN'
      });
    } catch (error) {
      console.error('Create case error:', error);
      res.status(500).json({ error: 'Failed to create case' });
    }
  }
);

// Get all cases
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { status, page = 1, limit = 20, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (status) {
      whereClause += ` AND c.status = $${paramIndex++}`;
      params.push(status);
    }

    if (search) {
      whereClause += ` AND (c.case_number ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex} OR c.fir_number ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(`
      SELECT 
        c.*,
        u.name as created_by_name,
        inv.name as investigator_name,
        (SELECT COUNT(*) FROM evidence WHERE case_id = c.id) as evidence_count
      FROM cases c
      JOIN users u ON c.created_by = u.id
      LEFT JOIN users inv ON c.assigned_investigator = inv.id
      ${whereClause}
      ORDER BY c.created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, [...params, limit, offset]);

    const countResult = await query(`
      SELECT COUNT(*) as total FROM cases c ${whereClause}
    `, params);

    res.json({
      cases: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get cases error:', error);
    res.status(500).json({ error: 'Failed to fetch cases' });
  }
});

// Get single case with evidence
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const caseResult = await query(`
      SELECT 
        c.*,
        u.name as created_by_name,
        inv.name as investigator_name
      FROM cases c
      JOIN users u ON c.created_by = u.id
      LEFT JOIN users inv ON c.assigned_investigator = inv.id
      WHERE c.id = $1
    `, [id]);

    if (caseResult.rows.length === 0) {
      return res.status(404).json({ error: 'Case not found' });
    }

    // Get evidence for this case
    const evidenceResult = await query(`
      SELECT 
        e.*,
        u.name as uploader_name,
        cu.name as custodian_name
      FROM evidence e
      JOIN users u ON e.uploader_id = u.id
      LEFT JOIN users cu ON e.current_custodian_id = cu.id
      WHERE e.case_id = $1
      ORDER BY e.created_at DESC
    `, [id]);

    res.json({
      ...caseResult.rows[0],
      evidence: evidenceResult.rows
    });
  } catch (error) {
    console.error('Get case detail error:', error);
    res.status(500).json({ error: 'Failed to fetch case details' });
  }
});

// Update case
router.put('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, status, assigned_investigator } = req.body;

    const result = await query(`
      UPDATE cases 
      SET title = COALESCE($1, title),
          description = COALESCE($2, description),
          status = COALESCE($3, status),
          assigned_investigator = COALESCE($4, assigned_investigator),
          updated_at = NOW()
      WHERE id = $5
      RETURNING *
    `, [title, description, status, assigned_investigator, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Case not found' });
    }

    // Log audit
    await auditService.log({
      userId: req.user!.userId,
      action: 'CASE_UPDATED',
      resourceType: 'case',
      resourceId: id,
      details: { title, status },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update case error:', error);
    res.status(500).json({ error: 'Failed to update case' });
  }
});

// Get case statistics
router.get('/stats/summary', authenticate, async (req: Request, res: Response) => {
  try {
    const result = await query(`
      SELECT 
        COUNT(*) FILTER (WHERE status = 'OPEN') as open_cases,
        COUNT(*) FILTER (WHERE status = 'CLOSED') as closed_cases,
        COUNT(*) FILTER (WHERE status = 'IN_COURT') as in_court_cases,
        COUNT(*) as total_cases
      FROM cases
    `);

    const evidenceStats = await query(`
      SELECT 
        COUNT(*) as total_evidence,
        COUNT(*) FILTER (WHERE status = 'PENDING_ACCEPTANCE') as pending_evidence,
        COUNT(*) FILTER (WHERE status = 'IN_STORAGE') as stored_evidence
      FROM evidence
    `);

    res.json({
      cases: result.rows[0],
      evidence: evidenceStats.rows[0]
    });
  } catch (error) {
    console.error('Get case stats error:', error);
    res.status(500).json({ error: 'Failed to fetch case statistics' });
  }
});

export default router;
