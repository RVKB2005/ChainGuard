import { pool } from '../config/database.js';

const migrations = `
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- User Roles Enum
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('ADMIN', 'UPLOADER', 'CUSTODIAN', 'INVESTIGATOR', 'FORENSIC', 'PROSECUTOR', 'AUDITOR');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Evidence Type Enum
DO $$ BEGIN
  CREATE TYPE evidence_type AS ENUM ('VIDEO', 'IMAGE', 'AUDIO', 'DOCUMENT', 'OTHER');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Evidence Status Enum
DO $$ BEGIN
  CREATE TYPE evidence_status AS ENUM ('PENDING_ACCEPTANCE', 'IN_STORAGE', 'IN_TRANSFER', 'WITH_LAB', 'PRESENTED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Chain of Custody Event Type Enum
DO $$ BEGIN
  CREATE TYPE coc_event_type AS ENUM (
    'EVIDENCE_REGISTERED', 
    'CUSTODY_ACCEPTED', 
    'CUSTODY_REJECTED',
    'CUSTODY_TRANSFER_REQUESTED', 
    'CUSTODY_TRANSFERRED', 
    'ANALYSIS_STARTED',
    'ANALYSIS_UPLOADED', 
    'CERTIFICATE_GENERATED',
    'EVIDENCE_ACCESSED',
    'EVIDENCE_DOWNLOADED',
    'EVIDENCE_VERIFIED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Transfer Status Enum
DO $$ BEGIN
  CREATE TYPE transfer_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Access Request Status Enum
DO $$ BEGIN
  CREATE TYPE access_request_status AS ENUM ('PENDING', 'APPROVED', 'DENIED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Case Status Enum
DO $$ BEGIN
  CREATE TYPE case_status AS ENUM ('OPEN', 'CLOSED', 'IN_COURT');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  role user_role NOT NULL,
  agency_id VARCHAR(100),
  badge_number VARCHAR(50),
  designation VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Cases Table
CREATE TABLE IF NOT EXISTS cases (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_number VARCHAR(50) UNIQUE NOT NULL,
  fir_number VARCHAR(50),
  title VARCHAR(500) NOT NULL,
  description TEXT,
  created_by UUID REFERENCES users(id),
  assigned_investigator UUID REFERENCES users(id),
  status case_status DEFAULT 'OPEN',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Evidence Table
CREATE TABLE IF NOT EXISTS evidence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evidence_number VARCHAR(50) UNIQUE NOT NULL,
  case_id UUID REFERENCES cases(id) NOT NULL,
  uploader_id UUID REFERENCES users(id) NOT NULL,
  evidence_type evidence_type NOT NULL,
  source_method VARCHAR(255) NOT NULL,
  collected_by VARCHAR(255) NOT NULL,
  collected_at TIMESTAMP WITH TIME ZONE NOT NULL,
  location VARCHAR(500),
  description TEXT NOT NULL,
  original_filename VARCHAR(500) NOT NULL,
  ipfs_hash VARCHAR(100) NOT NULL,
  file_hash VARCHAR(128) NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  status evidence_status DEFAULT 'PENDING_ACCEPTANCE',
  current_custodian_id UUID REFERENCES users(id),
  blockchain_tx_hash VARCHAR(128),
  blockchain_block_number BIGINT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Chain of Custody Events Table
CREATE TABLE IF NOT EXISTS coc_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evidence_id UUID REFERENCES evidence(id) NOT NULL,
  event_type coc_event_type NOT NULL,
  actor_user_id UUID REFERENCES users(id) NOT NULL,
  from_user_id UUID REFERENCES users(id),
  to_user_id UUID REFERENCES users(id),
  reason TEXT,
  notes TEXT,
  ip_address VARCHAR(45),
  user_agent TEXT,
  blockchain_tx_hash VARCHAR(128),
  blockchain_block_number BIGINT,
  occurred_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Custody Transfers Table
CREATE TABLE IF NOT EXISTS custody_transfers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evidence_id UUID REFERENCES evidence(id) NOT NULL,
  from_user_id UUID REFERENCES users(id) NOT NULL,
  to_user_id UUID REFERENCES users(id) NOT NULL,
  reason TEXT NOT NULL,
  notes TEXT,
  status transfer_status DEFAULT 'PENDING',
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP WITH TIME ZONE,
  blockchain_tx_hash VARCHAR(128)
);

-- Analysis Reports Table
CREATE TABLE IF NOT EXISTS analysis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evidence_id UUID REFERENCES evidence(id) NOT NULL,
  analyst_user_id UUID REFERENCES users(id) NOT NULL,
  report_ipfs_hash VARCHAR(100) NOT NULL,
  report_file_hash VARCHAR(128) NOT NULL,
  tools_used TEXT NOT NULL,
  methodology TEXT NOT NULL,
  findings TEXT NOT NULL,
  conclusion TEXT NOT NULL,
  blockchain_tx_hash VARCHAR(128),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Section 65B Certificates Table
CREATE TABLE IF NOT EXISTS certificates_65b (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evidence_id UUID REFERENCES evidence(id) NOT NULL,
  generated_by UUID REFERENCES users(id) NOT NULL,
  certificate_number VARCHAR(50) UNIQUE NOT NULL,
  certifier_name VARCHAR(255) NOT NULL,
  certifier_designation VARCHAR(255) NOT NULL,
  organization VARCHAR(255) NOT NULL,
  computer_details TEXT NOT NULL,
  period_of_operation VARCHAR(255) NOT NULL,
  pdf_ipfs_hash VARCHAR(100) NOT NULL,
  blockchain_tx_hash VARCHAR(128),
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Evidence Access Requests Table
CREATE TABLE IF NOT EXISTS evidence_access_requests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evidence_id UUID REFERENCES evidence(id) NOT NULL,
  requester_id UUID REFERENCES users(id) NOT NULL,
  custodian_id UUID REFERENCES users(id),
  reason TEXT NOT NULL,
  justification TEXT,
  status access_request_status DEFAULT 'PENDING',
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  responded_at TIMESTAMP WITH TIME ZONE,
  response_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Evidence Access Grants Table
CREATE TABLE IF NOT EXISTS evidence_access_grants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  evidence_id UUID REFERENCES evidence(id) NOT NULL,
  user_id UUID REFERENCES users(id) NOT NULL,
  granted_by UUID REFERENCES users(id) NOT NULL,
  access_request_id UUID REFERENCES evidence_access_requests(id),
  granted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50) NOT NULL,
  resource_id UUID,
  details JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Refresh Tokens Table
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) NOT NULL,
  token VARCHAR(500) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_evidence_case_id ON evidence(case_id);
CREATE INDEX IF NOT EXISTS idx_evidence_uploader_id ON evidence(uploader_id);
CREATE INDEX IF NOT EXISTS idx_evidence_status ON evidence(status);
CREATE INDEX IF NOT EXISTS idx_evidence_custodian ON evidence(current_custodian_id);
CREATE INDEX IF NOT EXISTS idx_coc_events_evidence_id ON coc_events(evidence_id);
CREATE INDEX IF NOT EXISTS idx_coc_events_actor ON coc_events(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_custody_transfers_evidence ON custody_transfers(evidence_id);
CREATE INDEX IF NOT EXISTS idx_custody_transfers_status ON custody_transfers(status);
CREATE INDEX IF NOT EXISTS idx_analysis_evidence ON analysis(evidence_id);
CREATE INDEX IF NOT EXISTS idx_certificates_evidence ON certificates_65b(evidence_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_evidence ON evidence_access_requests(evidence_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_requester ON evidence_access_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_custodian ON evidence_access_requests(custodian_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_status ON evidence_access_requests(status);
CREATE INDEX IF NOT EXISTS idx_access_grants_evidence ON evidence_access_grants(evidence_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_user ON evidence_access_grants(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Update timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply update trigger to tables
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_cases_updated_at ON cases;
CREATE TRIGGER update_cases_updated_at BEFORE UPDATE ON cases FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_evidence_updated_at ON evidence;
CREATE TRIGGER update_evidence_updated_at BEFORE UPDATE ON evidence FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_access_requests_updated_at ON evidence_access_requests;
CREATE TRIGGER update_access_requests_updated_at BEFORE UPDATE ON evidence_access_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
`;

async function runMigrations() {
  console.log('Running database migrations...');
  
  try {
    await pool.query(migrations);
    console.log('Migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

runMigrations();
