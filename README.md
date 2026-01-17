# ChainGuard - Blockchain Evidence Management System

A production-grade web-based portal for tamper-proof digital evidence management with blockchain-backed chain of custody.

## Problem Statement

60%+ digital evidence errors occur due to:
- Manual handling
- Missing logs
- Insecure storage

## Solution

ChainGuard provides:
- **Tamper-proof digital evidence** - Files are hashed (SHA-256) and recorded on blockchain
- **Unbroken chain of custody** - Every action is immutably logged
- **Role-based access control** - 7 distinct roles with specific permissions
- **Verifiable audit logs** - Complete transparency for compliance
- **Court admissibility** - Section 65B certificate generation for Indian courts

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│                    React + TypeScript                            │
│                    (Port 8080)                                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                         BACKEND                                  │
│                  Node.js + Express                               │
│                    (Port 3001)                                   │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  PostgreSQL │  │    IPFS     │  │  Blockchain Layer       │  │
│  │  (Render)   │  │  (Pinata)   │  │  (Hyperledger Fabric)   │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Role-Based Access Control

| Role | Description | Key Actions |
|------|-------------|-------------|
| **Evidence Reporter** | Police Officer / Field Investigator | Upload evidence, enter metadata |
| **Evidence Custodian** | Evidence Storage Officer | Accept/reject evidence, manage transfers, generate 65B certificates |
| **Case Supervisor** | Senior Police Official | View all case evidence, monitor custody timeline |
| **Forensic Analyst** | Digital Forensics Expert | Access assigned evidence, upload analysis reports |
| **Prosecutor** | Public Prosecutor / Legal Officer | Verify evidence, download 65B certificates |
| **External Auditor** | Oversight Authority | Full read-only audit access |
| **System Administrator** | Technical Admin | User management, system configuration |

## USP: Section 65B Certificate Generation

ChainGuard automatically generates court-compliant Section 65B certificates for electronic evidence in Indian courts, including:
- File hash (SHA-256)
- Blockchain transaction ID
- Timestamps
- System details
- Complete chain of custody

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Docker Desktop (for Hyperledger Fabric)
- Go 1.21+ (for chaincode)

### Option A: Quick Start (Simulation Mode)

If you don't have Docker/Fabric set up, the backend will automatically run in simulation mode with cryptographic hashing and database-backed audit trail.

```bash
# Backend
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

### Option B: Full Hyperledger Fabric Setup (Windows PowerShell)

1. **Start the Fabric Network**:
```powershell
cd backend/fabric/network/scripts

# Run complete setup (recommended)
.\setup-all.ps1

# Or run steps individually:
.\start-network.ps1    # Generate crypto, start containers
.\create-channel.ps1   # Create evidence channel
.\deploy-chaincode.ps1 # Deploy chaincode
```

2. **Start the Backend**:
```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

3. **Start the Frontend**:
```bash
cd frontend
npm install
npm run dev
```

4. **Stop the Network** (when done):
```powershell
cd backend/fabric/network/scripts
.\stop-network.ps1
```

### Fabric Network Components

| Component | URL | Description |
|-----------|-----|-------------|
| CA | https://localhost:7054 | Certificate Authority |
| Orderer | grpcs://localhost:7050 | Ordering Service |
| Peer | grpcs://localhost:7051 | Peer Node |
| Channel | evidence-channel | Application Channel |
| Chaincode | evidence v1.0 | Smart Contract |

### Default Credentials

After seeding:
- **Admin**: admin@chainguard.gov.in / admin123
- **Other roles**: [role]@chainguard.gov.in / password123

## API Endpoints

See `/api` endpoint on the backend for full API documentation.

## Environment Variables

### Backend (.env)

```env
PORT=3001
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret-key
PINATA_API_KEY=your-pinata-key
PINATA_API_SECRET=your-pinata-secret
PINATA_JWT=your-pinata-jwt
```

### Frontend (.env)

```env
VITE_API_URL=http://localhost:3001/api
```

## Technology Stack

- **Frontend**: React, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Node.js, Express, TypeScript
- **Database**: PostgreSQL (Render)
- **Storage**: IPFS (Pinata)
- **Blockchain**: Hyperledger Fabric 2.5
  - 1 Organization (Org1MSP)
  - 1 Peer Node
  - 1 Orderer (Solo)
  - Fabric CA for identity management
  - Evidence chaincode (Go)
- **Authentication**: JWT with refresh tokens

## Chaincode Functions

The evidence chaincode provides the following functions:

| Function | Description |
|----------|-------------|
| `RegisterEvidence` | Register new evidence with hash and metadata |
| `TransferCustody` | Transfer evidence custody between users |
| `AcceptEvidence` | Accept evidence into custody |
| `RecordAccess` | Log evidence access events |
| `RecordAnalysis` | Record forensic analysis submission |
| `RecordCertificate` | Record 65B certificate generation |
| `GetEvidence` | Retrieve evidence by ID |
| `GetEvidenceHistory` | Get complete evidence history |
| `GetCustodyChain` | Get chain of custody events |
| `GetAccessLogs` | Get access logs for evidence |
| `VerifyEvidence` | Verify evidence hash integrity |

## License

Proprietary - ChainGuard Evidence Management System
