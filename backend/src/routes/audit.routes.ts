import { Router, Request, Response } from 'express';
import { query } from '../config/database.js';
import { authenticate, authorize, permissions } from '../middleware/auth.js';
import { auditService } from '../services/audit.service.js';
import { blockchainService } from '../services/blockchain.service.js';

const router = Router();

// Get audit logs
router.get('/logs', authenticate, authorize(...permissions.canAudit), async (req: Request, res: Response) => {
  try {
    const { 
      user_id, 
      action, 
      resource_type, 
      resource_id,
      start_date,
      end_date,
      page = 1, 
      limit = 50 
    } = req.query;

    const result = await auditService.getLogs({
      userId: user_id as string,
      action: action as string,
      resourceType: resource_type as string,
      resourceId: resource_id as string,
      startDate: start_date ? new Date(start_date as string) : undefined,
      endDate: end_date ? new Date(end_date as string) : undefined,
      limit: Number(limit),
      offset: (Number(page) - 1) * Number(limit)
    });

    res.json({
      logs: result.logs,
      total: result.total,
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to fetch audit logs' });
  }
});

// Get audit summary
router.get('/summary', authenticate, authorize(...permissions.canAudit), async (req: Request, res: Response) => {
  try {
    const { days = 30 } = req.query;
    const summary = await auditService.getSummary(Number(days));
    res.json(summary);
  } catch (error) {
    console.error('Get audit summary error:', error);
    res.status(500).json({ error: 'Failed to fetch audit summary' });
  }
});

// Get user activity
router.get('/user/:userId', authenticate, authorize(...permissions.canAudit), async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { days = 30 } = req.query;
    
    const activity = await auditService.getUserActivity(userId, Number(days));
    res.json(activity);
  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({ error: 'Failed to fetch user activity' });
  }
});

// Get evidence access history
router.get('/evidence/:evidenceId', authenticate, authorize(...permissions.canAudit), async (req: Request, res: Response) => {
  try {
    const { evidenceId } = req.params;
    
    const history = await auditService.getEvidenceAccessHistory(evidenceId);
    res.json(history);
  } catch (error) {
    console.error('Get evidence access history error:', error);
    res.status(500).json({ error: 'Failed to fetch evidence access history' });
  }
});

// Detect anomalies
router.get('/anomalies', authenticate, authorize(...permissions.canAudit), async (req: Request, res: Response) => {
  try {
    const anomalies = await auditService.detectAnomalies();
    res.json(anomalies);
  } catch (error) {
    console.error('Detect anomalies error:', error);
    res.status(500).json({ error: 'Failed to detect anomalies' });
  }
});

// Get blockchain chain of custody for evidence
router.get('/blockchain/:evidenceId', authenticate, authorize(...permissions.canAudit), async (req: Request, res: Response) => {
  try {
    const { evidenceId } = req.params;
    
    const chainOfCustody = await blockchainService.getChainOfCustody(evidenceId);
    res.json(chainOfCustody);
  } catch (error) {
    console.error('Get blockchain CoC error:', error);
    res.status(500).json({ error: 'Failed to fetch blockchain chain of custody' });
  }
});

// Get blockchain network status
router.get('/blockchain/status', authenticate, async (req: Request, res: Response) => {
  try {
    const status = blockchainService.getNetworkStatus();
    res.json(status);
  } catch (error) {
    console.error('Get blockchain status error:', error);
    res.status(500).json({ error: 'Failed to fetch blockchain status' });
  }
});

// Export audit logs as CSV
router.get('/export', authenticate, authorize(...permissions.canAudit), async (req: Request, res: Response) => {
  try {
    const { start_date, end_date } = req.query;

    const result = await auditService.getLogs({
      startDate: start_date ? new Date(start_date as string) : undefined,
      endDate: end_date ? new Date(end_date as string) : undefined,
      limit: 10000,
      offset: 0
    });

    // Generate CSV
    const headers = ['Timestamp', 'User', 'Email', 'Role', 'Action', 'Resource Type', 'Resource ID', 'IP Address', 'Details'];
    const rows = result.logs.map(log => [
      new Date(log.created_at).toISOString(),
      log.user_name || 'Unknown',
      log.user_email || 'Unknown',
      log.user_role || 'Unknown',
      log.action,
      log.resource_type,
      log.resource_id || '',
      log.ip_address || '',
      JSON.stringify(log.details || {})
    ]);

    const csv = [headers.join(','), ...rows.map(row => row.map(cell => `"${cell}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="audit-logs-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Export audit logs error:', error);
    res.status(500).json({ error: 'Failed to export audit logs' });
  }
});

// Get compliance report
router.get('/compliance', authenticate, authorize(...permissions.canAudit), async (req: Request, res: Response) => {
  try {
    // Evidence registration compliance
    const registrationCompliance = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE blockchain_tx_hash IS NOT NULL) as blockchain_recorded,
        COUNT(*) FILTER (WHERE ipfs_hash IS NOT NULL) as ipfs_stored
      FROM evidence
    `);

    // Custody transfer compliance
    const transferCompliance = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE blockchain_tx_hash IS NOT NULL) as blockchain_recorded
      FROM custody_transfers
    `);

    // Certificate compliance
    const certificateCompliance = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE blockchain_tx_hash IS NOT NULL) as blockchain_recorded
      FROM certificates_65b
    `);

    // Access logging compliance
    const accessLogging = await query(`
      SELECT 
        COUNT(*) as total_accesses,
        COUNT(DISTINCT user_id) as unique_users
      FROM audit_logs
      WHERE action IN ('EVIDENCE_ACCESSED', 'EVIDENCE_DOWNLOADED')
        AND created_at >= NOW() - INTERVAL '30 days'
    `);

    const evidence = registrationCompliance.rows[0];
    const transfers = transferCompliance.rows[0];
    const certificates = certificateCompliance.rows[0];
    const access = accessLogging.rows[0];

    res.json({
      evidence_registration: {
        total: parseInt(evidence.total),
        blockchain_recorded: parseInt(evidence.blockchain_recorded),
        ipfs_stored: parseInt(evidence.ipfs_stored),
        compliance_rate: evidence.total > 0 ? (evidence.blockchain_recorded / evidence.total * 100).toFixed(2) : 100
      },
      custody_transfers: {
        total: parseInt(transfers.total),
        blockchain_recorded: parseInt(transfers.blockchain_recorded),
        compliance_rate: transfers.total > 0 ? (transfers.blockchain_recorded / transfers.total * 100).toFixed(2) : 100
      },
      certificates: {
        total: parseInt(certificates.total),
        blockchain_recorded: parseInt(certificates.blockchain_recorded),
        compliance_rate: certificates.total > 0 ? (certificates.blockchain_recorded / certificates.total * 100).toFixed(2) : 100
      },
      access_logging: {
        total_accesses_30d: parseInt(access.total_accesses),
        unique_users: parseInt(access.unique_users)
      },
      overall_compliance_score: calculateOverallCompliance(evidence, transfers, certificates)
    });
  } catch (error) {
    console.error('Get compliance report error:', error);
    res.status(500).json({ error: 'Failed to generate compliance report' });
  }
});

function calculateOverallCompliance(evidence: any, transfers: any, certificates: any): string {
  const evidenceScore = evidence.total > 0 ? evidence.blockchain_recorded / evidence.total : 1;
  const transferScore = transfers.total > 0 ? transfers.blockchain_recorded / transfers.total : 1;
  const certScore = certificates.total > 0 ? certificates.blockchain_recorded / certificates.total : 1;
  
  const overall = ((evidenceScore + transferScore + certScore) / 3 * 100).toFixed(2);
  return overall;
}

export default router;
