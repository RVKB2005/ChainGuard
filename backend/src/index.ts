import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config/index.js';
import { pool } from './config/database.js';
import { ipfsService } from './services/ipfs.service.js';
import { blockchainService } from './services/blockchain.service.js';

// Import routes
import authRoutes from './routes/auth.routes.js';
import evidenceRoutes from './routes/evidence.routes.js';
import transferRoutes from './routes/transfer.routes.js';
import analysisRoutes from './routes/analysis.routes.js';
import certificateRoutes from './routes/certificate.routes.js';
import caseRoutes from './routes/case.routes.js';
import userRoutes from './routes/user.routes.js';
import auditRoutes from './routes/audit.routes.js';
import accessRequestRoutes from './routes/access-request.routes.js';

const app = express();

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// CORS configuration
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests, please try again later' }
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Check database connection
    await pool.query('SELECT 1');
    
    // Check IPFS connection
    const ipfsConnected = await ipfsService.testConnection();
    
    // Get blockchain status
    const blockchainStatus = blockchainService.getNetworkStatus();

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'connected',
        ipfs: ipfsConnected ? 'connected' : 'disconnected',
        blockchain: blockchainStatus.connected ? 'connected' : 'disconnected'
      },
      blockchain: {
        network: blockchainStatus.networkName,
        currentBlock: blockchainStatus.currentBlock
      }
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Service unavailable'
    });
  }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/evidence', evidenceRoutes);
app.use('/api/transfers', transferRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/users', userRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/access-requests', accessRequestRoutes);

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    name: 'ChainGuard API',
    version: '1.0.0',
    description: 'Blockchain-based Digital Evidence Management System',
    endpoints: {
      auth: {
        'POST /api/auth/login': 'User login',
        'POST /api/auth/register': 'User registration',
        'POST /api/auth/refresh': 'Refresh access token',
        'POST /api/auth/logout': 'User logout',
        'GET /api/auth/me': 'Get current user'
      },
      evidence: {
        'POST /api/evidence/upload': 'Upload new evidence',
        'GET /api/evidence': 'List all evidence',
        'GET /api/evidence/:id': 'Get evidence details',
        'GET /api/evidence/:id/verify': 'Verify evidence hash',
        'GET /api/evidence/:id/download': 'Download evidence file',
        'POST /api/evidence/:id/accept': 'Accept evidence into custody',
        'POST /api/evidence/:id/reject': 'Reject evidence'
      },
      transfers: {
        'POST /api/transfers/request': 'Request custody transfer',
        'GET /api/transfers/pending': 'Get pending transfers',
        'GET /api/transfers': 'List all transfers',
        'POST /api/transfers/:id/respond': 'Approve/reject transfer',
        'GET /api/transfers/stats': 'Get transfer statistics'
      },
      analysis: {
        'POST /api/analysis/submit': 'Submit forensic analysis',
        'GET /api/analysis/evidence/:evidenceId': 'Get analysis for evidence',
        'GET /api/analysis/:id': 'Get analysis details',
        'GET /api/analysis': 'List all analysis',
        'GET /api/analysis/assigned/evidence': 'Get assigned evidence'
      },
      certificates: {
        'POST /api/certificates/generate': 'Generate 65B certificate',
        'GET /api/certificates/:id': 'Get certificate details',
        'GET /api/certificates/evidence/:evidenceId': 'Get certificates for evidence',
        'GET /api/certificates/:id/download': 'Download certificate PDF',
        'GET /api/certificates': 'List all certificates'
      },
      cases: {
        'POST /api/cases': 'Create new case',
        'GET /api/cases': 'List all cases',
        'GET /api/cases/:id': 'Get case details',
        'PUT /api/cases/:id': 'Update case',
        'GET /api/cases/stats/summary': 'Get case statistics'
      },
      users: {
        'GET /api/users': 'List all users (admin)',
        'GET /api/users/by-role/:role': 'Get users by role',
        'GET /api/users/:id': 'Get user details',
        'POST /api/users': 'Create user (admin)',
        'PUT /api/users/:id': 'Update user',
        'POST /api/users/:id/change-password': 'Change password',
        'POST /api/users/:id/deactivate': 'Deactivate user (admin)',
        'GET /api/users/stats/summary': 'Get user statistics'
      },
      audit: {
        'GET /api/audit/logs': 'Get audit logs',
        'GET /api/audit/summary': 'Get audit summary',
        'GET /api/audit/user/:userId': 'Get user activity',
        'GET /api/audit/evidence/:evidenceId': 'Get evidence access history',
        'GET /api/audit/anomalies': 'Detect anomalies',
        'GET /api/audit/blockchain/:evidenceId': 'Get blockchain CoC',
        'GET /api/audit/blockchain/status': 'Get blockchain status',
        'GET /api/audit/export': 'Export audit logs as CSV',
        'GET /api/audit/compliance': 'Get compliance report'
      }
    },
    roles: [
      'ADMIN - System Administrator',
      'UPLOADER - Evidence Reporter',
      'CUSTODIAN - Evidence Custodian',
      'INVESTIGATOR - Case Supervisor',
      'FORENSIC - Forensic Analyst',
      'PROSECUTOR - Prosecutor',
      'AUDITOR - External Auditor'
    ]
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large' });
    }
    return res.status(400).json({ error: err.message });
  }

  res.status(500).json({ 
    error: config.server.nodeEnv === 'production' 
      ? 'Internal server error' 
      : err.message 
  });
});

// Start server
const PORT = config.server.port;

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   ██████╗██╗  ██╗ █████╗ ██╗███╗   ██╗ ██████╗ ██╗   ██╗     ║
║  ██╔════╝██║  ██║██╔══██╗██║████╗  ██║██╔════╝ ██║   ██║     ║
║  ██║     ███████║███████║██║██╔██╗ ██║██║  ███╗██║   ██║     ║
║  ██║     ██╔══██║██╔══██║██║██║╚██╗██║██║   ██║██║   ██║     ║
║  ╚██████╗██║  ██║██║  ██║██║██║ ╚████║╚██████╔╝╚██████╔╝     ║
║   ╚═════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═══╝ ╚═════╝  ╚═════╝      ║
║                                                               ║
║   Blockchain Evidence Management System                       ║
║   Server running on port ${PORT}                                 ║
║   Environment: ${config.server.nodeEnv}                              ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});

export default app;
