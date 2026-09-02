import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../config/database.js';
import { authenticate, authorize, permissions } from '../middleware/auth.js';
import { auditService } from '../services/audit.service.js';

const router = Router();

// Get all users (admin only)
router.get('/', authenticate, authorize(...permissions.canManageUsers), async (req: Request, res: Response) => {
  try {
    const { role, is_active, page = 1, limit = 20, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (role) {
      whereClause += ` AND role = $${paramIndex++}`;
      params.push(role);
    }

    if (is_active !== undefined) {
      whereClause += ` AND is_active = $${paramIndex++}`;
      params.push(is_active === 'true');
    }

    if (search) {
      whereClause += ` AND (name ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(`
      SELECT id, email, name, role, agency_id, badge_number, designation, is_active, created_at
      FROM users
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT $${paramIndex++} OFFSET $${paramIndex}
    `, [...params, limit, offset]);

    const countResult = await query(`
      SELECT COUNT(*) as total FROM users ${whereClause}
    `, params);

    res.json({
      users: result.rows,
      total: parseInt(countResult.rows[0].total),
      page: Number(page),
      limit: Number(limit)
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get users by role (for transfers, assignments)
router.get('/by-role/:role', authenticate, async (req: Request, res: Response) => {
  try {
    const { role } = req.params;

    const result = await query(`
      SELECT id, name, email, designation, badge_number
      FROM users
      WHERE role = $1 AND is_active = true
      ORDER BY name
    `, [role]);

    res.json(result.rows);
  } catch (error) {
    console.error('Get users by role error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get single user
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Users can view their own profile, admins can view anyone
    if (id !== req.user!.userId && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await query(`
      SELECT id, email, name, role, agency_id, badge_number, designation, is_active, created_at
      FROM users
      WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Create user (admin only)
router.post('/', authenticate, authorize(...permissions.canManageUsers), async (req: Request, res: Response) => {
  try {
    const { email, password, name, role, agency_id, badge_number, designation } = req.body;

    // Check if email exists
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = uuidv4();

    await query(`
      INSERT INTO users (id, email, password_hash, name, role, agency_id, badge_number, designation)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `, [userId, email.toLowerCase(), passwordHash, name, role, agency_id, badge_number, designation]);

    // Log audit
    await auditService.log({
      userId: req.user!.userId,
      action: 'USER_CREATED',
      resourceType: 'user',
      resourceId: userId,
      details: { email, role },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.status(201).json({
      id: userId,
      email: email.toLowerCase(),
      name,
      role,
      agency_id,
      badge_number,
      designation,
      is_active: true
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user
router.put('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, designation, badge_number, agency_id, role, is_active } = req.body;

    // Users can update their own profile (limited fields), admins can update anyone
    const isOwnProfile = id === req.user!.userId;
    const isAdmin = req.user!.role === 'ADMIN';

    if (!isOwnProfile && !isAdmin) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Non-admins can only update certain fields
    if (!isAdmin && (role !== undefined || is_active !== undefined)) {
      return res.status(403).json({ error: 'Cannot modify role or active status' });
    }

    const result = await query(`
      UPDATE users 
      SET name = COALESCE($1, name),
          designation = COALESCE($2, designation),
          badge_number = COALESCE($3, badge_number),
          agency_id = COALESCE($4, agency_id),
          role = COALESCE($5, role),
          is_active = COALESCE($6, is_active),
          updated_at = NOW()
      WHERE id = $7
      RETURNING id, email, name, role, agency_id, badge_number, designation, is_active
    `, [name, designation, badge_number, agency_id, role, is_active, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Log audit
    await auditService.log({
      userId: req.user!.userId,
      action: 'USER_UPDATED',
      resourceType: 'user',
      resourceId: id,
      details: { name, role, is_active },
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Change password
router.post('/:id/change-password', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { current_password, new_password } = req.body;

    // Users can only change their own password
    if (id !== req.user!.userId && req.user!.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get current password hash
    const userResult = await query('SELECT password_hash FROM users WHERE id = $1', [id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password (skip for admin changing other user's password)
    if (id === req.user!.userId) {
      const isValid = await bcrypt.compare(current_password, userResult.rows[0].password_hash);
      if (!isValid) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(new_password, 12);

    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newPasswordHash, id]);

    // Log audit
    await auditService.log({
      userId: req.user!.userId,
      action: 'PASSWORD_CHANGED',
      resourceType: 'user',
      resourceId: id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// Deactivate user (admin only)
router.post('/:id/deactivate', authenticate, authorize(...permissions.canManageUsers), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Cannot deactivate yourself
    if (id === req.user!.userId) {
      return res.status(400).json({ error: 'Cannot deactivate your own account' });
    }

    await query('UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1', [id]);

    // Invalidate all refresh tokens
    await query('DELETE FROM refresh_tokens WHERE user_id = $1', [id]);

    // Log audit
    await auditService.log({
      userId: req.user!.userId,
      action: 'USER_DEACTIVATED',
      resourceType: 'user',
      resourceId: id,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent']
    });

    res.json({ message: 'User deactivated successfully' });
  } catch (error) {
    console.error('Deactivate user error:', error);
    res.status(500).json({ error: 'Failed to deactivate user' });
  }
});

// Get user statistics
router.get('/stats/summary', authenticate, authorize(...permissions.canManageUsers), async (req: Request, res: Response) => {
  try {
    const result = await query(`
      SELECT 
        role,
        COUNT(*) as count,
        COUNT(*) FILTER (WHERE is_active = true) as active_count
      FROM users
      GROUP BY role
      ORDER BY role
    `);

    const totalResult = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_active = true) as active,
        COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days') as new_this_week
      FROM users
    `);

    res.json({
      by_role: result.rows,
      totals: totalResult.rows[0]
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({ error: 'Failed to fetch user statistics' });
  }
});

export default router;
