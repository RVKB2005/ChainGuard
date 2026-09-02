import bcrypt from 'bcryptjs';
import { pool } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

async function seed() {
  console.log('Seeding database...');

  try {
    // Create default admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    const adminId = uuidv4();
    
    await pool.query(`
      INSERT INTO users (id, email, password_hash, name, role, designation, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (email) DO NOTHING
    `, [adminId, 'admin@chainguard.gov.in', adminPassword, 'System Administrator', 'ADMIN', 'IT Administrator', true]);

    // Create sample users for each role
    const sampleUsers = [
      { email: 'reporter@chainguard.gov.in', name: 'Officer Rajesh Kumar', role: 'UPLOADER', designation: 'Police Constable', badge: 'PC-1234' },
      { email: 'custodian@chainguard.gov.in', name: 'Inspector Priya Sharma', role: 'CUSTODIAN', designation: 'Evidence Custodian', badge: 'EC-5678' },
      { email: 'supervisor@chainguard.gov.in', name: 'DCP Amit Singh', role: 'INVESTIGATOR', designation: 'Deputy Commissioner', badge: 'DCP-001' },
      { email: 'forensic@chainguard.gov.in', name: 'Dr. Meera Patel', role: 'FORENSIC', designation: 'Digital Forensics Expert', badge: 'DF-9012' },
      { email: 'prosecutor@chainguard.gov.in', name: 'Adv. Suresh Reddy', role: 'PROSECUTOR', designation: 'Public Prosecutor', badge: 'PP-3456' },
      { email: 'auditor@chainguard.gov.in', name: 'CA Anita Desai', role: 'AUDITOR', designation: 'External Auditor', badge: 'EA-7890' },
    ];

    const defaultPassword = await bcrypt.hash('password123', 12);
    
    for (const user of sampleUsers) {
      const userId = uuidv4();
      await pool.query(`
        INSERT INTO users (id, email, password_hash, name, role, designation, badge_number, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (email) DO NOTHING
      `, [userId, user.email, defaultPassword, user.name, user.role, user.designation, user.badge, true]);
    }

    // Create sample cases
    const caseIds: string[] = [];
    const sampleCases = [
      { number: 'CASE-2025-001', fir: 'FIR-2025-1234', title: 'Cyber Fraud Investigation - Online Banking Scam', description: 'Investigation into large-scale online banking fraud affecting multiple victims' },
      { number: 'CASE-2025-002', fir: 'FIR-2025-1235', title: 'Data Theft - Corporate Espionage', description: 'Investigation into theft of proprietary data from tech company' },
      { number: 'CASE-2025-003', fir: 'FIR-2025-1236', title: 'Online Harassment Case', description: 'Cyberstalking and harassment through social media platforms' },
    ];

    // Get admin user id for case creation
    const adminResult = await pool.query(`SELECT id FROM users WHERE email = 'admin@chainguard.gov.in'`);
    const creatorId = adminResult.rows[0]?.id;

    for (const caseData of sampleCases) {
      const caseId = uuidv4();
      caseIds.push(caseId);
      await pool.query(`
        INSERT INTO cases (id, case_number, fir_number, title, description, created_by, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (case_number) DO NOTHING
      `, [caseId, caseData.number, caseData.fir, caseData.title, caseData.description, creatorId, 'OPEN']);
    }

    console.log('Database seeded successfully!');
    console.log('\nDefault credentials:');
    console.log('Admin: admin@chainguard.gov.in / admin123');
    console.log('All other users: [role]@chainguard.gov.in / password123');
    
  } catch (error) {
    console.error('Seeding failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

seed();
