import { pool } from '../config/database.js';

const accessRequestMigrations = `
-- Access Request Status Enum
DO $$ BEGIN
  CREATE TYPE access_request_status AS ENUM ('PENDING', 'APPROVED', 'DENIED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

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
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Evidence Access Grants Table (tracks approved access)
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

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_access_requests_evidence ON evidence_access_requests(evidence_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_requester ON evidence_access_requests(requester_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_custodian ON evidence_access_requests(custodian_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_status ON evidence_access_requests(status);
CREATE INDEX IF NOT EXISTS idx_access_grants_evidence ON evidence_access_grants(evidence_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_user ON evidence_access_grants(user_id);
CREATE INDEX IF NOT EXISTS idx_access_grants_active ON evidence_access_grants(is_active);

-- Update timestamp trigger for access requests
DROP TRIGGER IF EXISTS update_access_requests_updated_at ON evidence_access_requests;
CREATE TRIGGER update_access_requests_updated_at 
  BEFORE UPDATE ON evidence_access_requests 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically grant access to evidence uploader
CREATE OR REPLACE FUNCTION grant_uploader_access()
RETURNS TRIGGER AS $$
BEGIN
  -- Grant automatic access to the uploader
  INSERT INTO evidence_access_grants (evidence_id, user_id, granted_by, granted_at, is_active)
  VALUES (NEW.id, NEW.uploader_id, NEW.uploader_id, CURRENT_TIMESTAMP, true)
  ON CONFLICT DO NOTHING;
  
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to auto-grant access to uploader when evidence is created
DROP TRIGGER IF EXISTS auto_grant_uploader_access ON evidence;
CREATE TRIGGER auto_grant_uploader_access 
  AFTER INSERT ON evidence 
  FOR EACH ROW EXECUTE FUNCTION grant_uploader_access();
`;

async function runAccessRequestMigrations() {
  console.log('Running access request migrations...');
  
  try {
    await pool.query(accessRequestMigrations);
    console.log('Access request migrations completed successfully!');
  } catch (error) {
    console.error('Access request migration failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

runAccessRequestMigrations();