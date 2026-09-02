import { query } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

interface AuditLogEntry {
  userId: string | null;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditService {
  /**
   * Log an audit event
   */
  async log(entry: AuditLogEntry): Promise<string> {
    const id = uuidv4();
    
    await query(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, details, ip_address, user_agent)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [
      id,
      entry.userId || null, // Handle null userId properly
      entry.action,
      entry.resourceType,
      entry.resourceId,
      entry.details ? JSON.stringify(entry.details) : null,
      entry.ipAddress,
      entry.userAgent
    ]);

    return id;
  }

  /**
   * Get audit logs with filters
   */
  async getLogs(filters: {
    userId?: string;
    action?: string;
    resourceType?: string;
    resourceId?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }) {
    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (filters.userId) {
      whereClause += ` AND user_id = $${paramIndex++}`;
      params.push(filters.userId);
    }

    if (filters.action) {
      whereClause += ` AND action LIKE $${paramIndex++}`;
      params.push(`%${filters.action}%`);
    }

    if (filters.resourceType) {
      whereClause += ` AND resource_type = $${paramIndex++}`;
      params.push(filters.resourceType);
    }

    if (filters.resourceId) {
      whereClause += ` AND resource_id = $${paramIndex++}`;
      params.push(filters.resourceId);
    }

    if (filters.startDate) {
      whereClause += ` AND created_at >= $${paramIndex++}`;
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      whereClause += ` AND created_at <= $${paramIndex++}`;
      params.push(filters.endDate);
    }

    const limit = filters.limit || 100;
    const offset = filters.offset || 0;

    const result = await query(`
      SELECT al.*, u.name as user_name, u.email as user_email, u.role as user_role
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      ${whereClause}
      ORDER BY al.created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, [...params, limit, offset]);

    const countResult = await query(`
      SELECT COUNT(*) as total FROM audit_logs ${whereClause}
    `, params);

    return {
      logs: result.rows,
      total: parseInt(countResult.rows[0].total),
      limit,
      offset
    };
  }

  /**
   * Get audit summary statistics
   */
  async getSummary(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const result = await query(`
      SELECT 
        action,
        resource_type,
        COUNT(*) as count,
        DATE(created_at) as date
      FROM audit_logs
      WHERE created_at >= $1
      GROUP BY action, resource_type, DATE(created_at)
      ORDER BY date DESC, count DESC
    `, [startDate]);

    const totalResult = await query(`
      SELECT 
        COUNT(*) as total_events,
        COUNT(DISTINCT user_id) as unique_users,
        COUNT(DISTINCT resource_id) as unique_resources
      FROM audit_logs
      WHERE created_at >= $1
    `, [startDate]);

    const actionBreakdown = await query(`
      SELECT action, COUNT(*) as count
      FROM audit_logs
      WHERE created_at >= $1
      GROUP BY action
      ORDER BY count DESC
    `, [startDate]);

    return {
      summary: totalResult.rows[0],
      byDate: result.rows,
      byAction: actionBreakdown.rows
    };
  }

  /**
   * Get user activity
   */
  async getUserActivity(userId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const result = await query(`
      SELECT 
        action,
        resource_type,
        resource_id,
        details,
        ip_address,
        created_at
      FROM audit_logs
      WHERE user_id = $1 AND created_at >= $2
      ORDER BY created_at DESC
      LIMIT 100
    `, [userId, startDate]);

    return result.rows;
  }

  /**
   * Get evidence access history
   */
  async getEvidenceAccessHistory(evidenceId: string) {
    const result = await query(`
      SELECT 
        al.*,
        u.name as user_name,
        u.role as user_role
      FROM audit_logs al
      JOIN users u ON al.user_id = u.id
      WHERE al.resource_id = $1 AND al.resource_type = 'evidence'
      ORDER BY al.created_at DESC
    `, [evidenceId]);

    return result.rows;
  }

  /**
   * Detect anomalies in audit logs
   */
  async detectAnomalies() {
    const anomalies: any[] = [];

    // Check for rapid sequential transfers
    const rapidTransfers = await query(`
      SELECT evidence_id, COUNT(*) as transfer_count
      FROM custody_transfers
      WHERE requested_at >= NOW() - INTERVAL '2 hours'
      GROUP BY evidence_id
      HAVING COUNT(*) >= 3
    `);

    for (const row of rapidTransfers.rows) {
      anomalies.push({
        type: 'RAPID_TRANSFERS',
        severity: 'medium',
        evidenceId: row.evidence_id,
        detail: `${row.transfer_count} custody transfers in 2 hours`,
        detectedAt: new Date()
      });
    }

    // Check for unusual access times (outside 6 AM - 10 PM)
    const unusualAccess = await query(`
      SELECT al.*, u.name as user_name
      FROM audit_logs al
      JOIN users u ON al.user_id = u.id
      WHERE al.created_at >= NOW() - INTERVAL '24 hours'
        AND (EXTRACT(HOUR FROM al.created_at) < 6 OR EXTRACT(HOUR FROM al.created_at) > 22)
        AND al.action IN ('EVIDENCE_ACCESSED', 'EVIDENCE_DOWNLOADED')
      ORDER BY al.created_at DESC
      LIMIT 10
    `);

    for (const row of unusualAccess.rows) {
      anomalies.push({
        type: 'UNUSUAL_ACCESS_TIME',
        severity: 'low',
        userId: row.user_id,
        userName: row.user_name,
        detail: `Evidence accessed at ${new Date(row.created_at).toLocaleTimeString()}`,
        detectedAt: new Date()
      });
    }

    // Check for multiple failed access attempts
    const failedAttempts = await query(`
      SELECT user_id, COUNT(*) as attempt_count
      FROM audit_logs
      WHERE action = 'LOGIN_FAILED'
        AND created_at >= NOW() - INTERVAL '1 hour'
      GROUP BY user_id
      HAVING COUNT(*) >= 5
    `);

    for (const row of failedAttempts.rows) {
      anomalies.push({
        type: 'MULTIPLE_FAILED_LOGINS',
        severity: 'high',
        userId: row.user_id,
        detail: `${row.attempt_count} failed login attempts in 1 hour`,
        detectedAt: new Date()
      });
    }

    return anomalies;
  }
}

export const auditService = new AuditService();
