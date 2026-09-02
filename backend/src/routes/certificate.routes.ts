import { Router, Request, Response } from 'express';
import { query } from '../config/database.js';
import { authenticate, authorize, permissions } from '../middleware/auth.js';
import { validate, schemas } from '../middleware/validation.js';
import { certificateService } from '../services/certificate.service.js';
import { ipfsService } from '../services/ipfs.service.js';
import { auditService } from '../services/audit.service.js';

const router = Router();

// Generate Section 65B Certificate
router.post(
  '/generate',
  authenticate,
  authorize(...permissions.canGenerateCertificate),
  validate(schemas.certificate65B),
  async (req: Request, res: Response) => {
    try {
      const {
        evidence_id,
        certifier_name,
        certifier_designation,
        organization,
        computer_details,
        period_of_operation
      } = req.body;

      // Verify evidence exists
      const evidenceResult = await query(
        'SELECT id, evidence_number FROM evidence WHERE id = $1',
        [evidence_id]
      );

      if (evidenceResult.rows.length === 0) {
        return res.status(404).json({ error: 'Evidence not found' });
      }

      // Generate certificate
      const result = await certificateService.generate65BCertificate({
        evidenceId: evidence_id,
        certifierName: certifier_name,
        certifierDesignation: certifier_designation,
        organization,
        computerDetails: computer_details,
        periodOfOperation: period_of_operation,
        generatedBy: req.user!.userId
      });

      // Log audit
      await auditService.log({
        userId: req.user!.userId,
        action: 'CERTIFICATE_65B_GENERATED',
        resourceType: 'certificate',
        resourceId: result.certificateId,
        details: {
          evidenceId: evidence_id,
          certificateNumber: result.certificateNumber,
          txHash: result.txHash
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });

      res.status(201).json({
        certificate_id: result.certificateId,
        certificate_number: result.certificateNumber,
        ipfs_hash: result.ipfsHash,
        blockchain_tx_hash: result.txHash,
        blockchain_block_number: result.blockNumber,
        download_url: ipfsService.getGatewayUrl(result.ipfsHash)
      });
    } catch (error) {
      console.error('Certificate generation error:', error);
      res.status(500).json({ error: 'Failed to generate certificate' });
    }
  }
);

// Get certificate by ID
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const certificate = await certificateService.getCertificate(id);

    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    res.json({
      ...certificate,
      download_url: ipfsService.getGatewayUrl(certificate.pdf_ipfs_hash)
    });
  } catch (error) {
    console.error('Get certificate error:', error);
    res.status(500).json({ error: 'Failed to fetch certificate' });
  }
});

// Get certificates for evidence
router.get('/evidence/:evidenceId', authenticate, async (req: Request, res: Response) => {
  try {
    const { evidenceId } = req.params;

    const certificates = await certificateService.getCertificatesForEvidence(evidenceId);

    res.json(certificates.map(cert => ({
      ...cert,
      download_url: ipfsService.getGatewayUrl(cert.pdf_ipfs_hash)
    })));
  } catch (error) {
    console.error('Get certificates for evidence error:', error);
    res.status(500).json({ error: 'Failed to fetch certificates' });
  }
});

// Download certificate PDF
router.get('/:id/download', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const certificate = await certificateService.getCertificate(id);

    if (!certificate) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    // Log download
    await auditService.log({
      userId: req.user!.userId,
      action: 'CERTIFICATE_DOWNLOADED',
      resourceType: 'certificate',
      resourceId: id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    // Get PDF from IPFS
    const pdfBuffer = await ipfsService.getFile(certificate.pdf_ipfs_hash);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="65B-Certificate-${certificate.certificate_number}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Download certificate error:', error);
    res.status(500).json({ error: 'Failed to download certificate' });
  }
});

// Get all certificates (for prosecutors)
router.get('/', authenticate, authorize(...permissions.canVerifyEvidence), async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    const result = await query(`
      SELECT 
        c.*,
        e.evidence_number,
        e.description as evidence_description,
        cs.case_number,
        u.name as generated_by_name
      FROM certificates_65b c
      JOIN evidence e ON c.evidence_id = e.id
      JOIN cases cs ON e.case_id = cs.id
      JOIN users u ON c.generated_by = u.id
      ORDER BY c.generated_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset]);

    const countResult = await query('SELECT COUNT(*) as total FROM certificates_65b');

    res.json({
      certificates: result.rows.map(cert => ({
        ...cert,
        download_url: ipfsService.getGatewayUrl(cert.pdf_ipfs_hash)
      })),
      total: parseInt(countResult.rows[0].total),
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get all certificates error:', error);
    res.status(500).json({ error: 'Failed to fetch certificates' });
  }
});

export default router;
