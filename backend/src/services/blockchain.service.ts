import crypto from 'crypto';
import * as path from 'path';
import * as fs from 'fs';
import { Gateway, Wallets, Contract, Network, Wallet } from 'fabric-network';
import FabricCAServices from 'fabric-ca-client';
import { query } from '../config/database.js';
import { BlockchainEvidenceRecord, BlockchainCustodyEvent } from '../types/index.js';

/**
 * Blockchain Service for ChainGuard
 * 
 * This service connects to Hyperledger Fabric network for immutable
 * evidence management and chain of custody tracking.
 */

const CHANNEL_NAME = 'evidence-channel';
const CHAINCODE_NAME = 'evidence';
const WALLET_PATH = path.join(process.cwd(), 'wallet');
const CONNECTION_PROFILE_PATH = path.join(process.cwd(), 'fabric', 'connection-profile.json');

// Fallback simulation mode when Fabric is not available
let simulationMode = false;
let currentBlockNumber = 1000000;

export class BlockchainService {
  private gateway: Gateway | null = null;
  private network: Network | null = null;
  private contract: Contract | null = null;
  private wallet: Wallet | null = null;
  private connected: boolean = false;
  private connectionError: string | null = null;

  constructor() {
    this.initializeNetwork();
  }

  /**
   * Initialize connection to Fabric network
   */
  private async initializeNetwork(): Promise<void> {
    try {
      // Check if connection profile exists
      if (!fs.existsSync(CONNECTION_PROFILE_PATH)) {
        console.log('Connection profile not found, running in simulation mode');
        simulationMode = true;
        this.connected = true;
        return;
      }

      // Load connection profile
      const ccpJSON = fs.readFileSync(CONNECTION_PROFILE_PATH, 'utf8');
      const ccp = JSON.parse(ccpJSON);

      // Create wallet
      this.wallet = await Wallets.newFileSystemWallet(WALLET_PATH);
      console.log(`Wallet path: ${WALLET_PATH}`);

      // Check if admin identity exists, if not load from crypto-config
      const adminIdentity = await this.wallet.get('admin');
      if (!adminIdentity) {
        console.log('Admin identity not found in wallet, loading from crypto-config...');
        await this.loadAdminFromCryptoConfig();
      }

      // Connect to gateway with discovery disabled (we know our network)
      this.gateway = new Gateway();
      await this.gateway.connect(ccp, {
        wallet: this.wallet,
        identity: 'admin',
        discovery: { enabled: false, asLocalhost: true }
      });

      // Get network and contract
      this.network = await this.gateway.getNetwork(CHANNEL_NAME);
      this.contract = this.network.getContract(CHAINCODE_NAME);

      this.connected = true;
      simulationMode = false;
      console.log('Connected to Hyperledger Fabric network');
    } catch (error: any) {
      console.error('Failed to connect to Fabric network:', error.message);
      this.connectionError = error.message;
      simulationMode = true;
      this.connected = true; // Still mark as connected for simulation mode
      console.log('Running in simulation mode');
    }
  }

  /**
   * Load admin identity from crypto-config (pre-generated credentials)
   */
  private async loadAdminFromCryptoConfig(): Promise<void> {
    try {
      const cryptoPath = path.join(process.cwd(), 'fabric', 'network', 'crypto-config');
      const orgPath = path.join(cryptoPath, 'peerOrganizations', 'org1.chainguard.com');
      const adminPath = path.join(orgPath, 'users', 'Admin@org1.chainguard.com');

      // Read certificate
      const certPath = path.join(adminPath, 'msp', 'signcerts', 'Admin@org1.chainguard.com-cert.pem');
      const cert = fs.readFileSync(certPath).toString();

      // Read private key (find the file in keystore)
      const keyStorePath = path.join(adminPath, 'msp', 'keystore');
      const keyFiles = fs.readdirSync(keyStorePath);
      const keyFile = keyFiles.find(f => f.endsWith('_sk')) || keyFiles[0];
      const key = fs.readFileSync(path.join(keyStorePath, keyFile)).toString();

      // Create identity
      const x509Identity = {
        credentials: {
          certificate: cert,
          privateKey: key
        },
        mspId: 'Org1MSP',
        type: 'X.509'
      };

      await this.wallet!.put('admin', x509Identity);
      console.log('Admin identity loaded from crypto-config and stored in wallet');
    } catch (error: any) {
      console.error('Failed to load admin from crypto-config:', error.message);
      // Fall back to CA enrollment
      console.log('Falling back to CA enrollment...');
      const ccpJSON = fs.readFileSync(CONNECTION_PROFILE_PATH, 'utf8');
      const ccp = JSON.parse(ccpJSON);
      await this.enrollAdmin(ccp);
    }
  }


  /**
   * Enroll admin user with Fabric CA
   */
  private async enrollAdmin(ccp: any): Promise<void> {
    try {
      const caInfo = ccp.certificateAuthorities['ca.org1.chainguard.com'];
      const caTLSCACerts = caInfo.tlsCACerts?.path 
        ? fs.readFileSync(path.resolve(process.cwd(), caInfo.tlsCACerts.path)).toString()
        : undefined;

      const ca = new FabricCAServices(caInfo.url, {
        trustedRoots: caTLSCACerts ? [caTLSCACerts] : [],
        verify: false
      }, caInfo.caName);

      // Enroll admin
      const enrollment = await ca.enroll({
        enrollmentID: 'admin',
        enrollmentSecret: 'adminpw'
      });

      // Create identity
      const x509Identity = {
        credentials: {
          certificate: enrollment.certificate,
          privateKey: enrollment.key.toBytes()
        },
        mspId: 'Org1MSP',
        type: 'X.509'
      };

      await this.wallet!.put('admin', x509Identity);
      console.log('Admin user enrolled and stored in wallet');
    } catch (error: any) {
      console.error('Failed to enroll admin:', error.message);
      throw error;
    }
  }

  /**
   * Register and enroll a new user
   */
  async registerUser(userId: string, userRole: string): Promise<{ certificate: string; privateKey: string }> {
    if (simulationMode) {
      return {
        certificate: `SIMULATED_CERT_${userId}`,
        privateKey: `SIMULATED_KEY_${userId}`
      };
    }

    try {
      const ccpJSON = fs.readFileSync(CONNECTION_PROFILE_PATH, 'utf8');
      const ccp = JSON.parse(ccpJSON);
      const caInfo = ccp.certificateAuthorities['ca.org1.chainguard.com'];
      
      const caTLSCACerts = caInfo.tlsCACerts?.path 
        ? fs.readFileSync(path.resolve(process.cwd(), caInfo.tlsCACerts.path)).toString()
        : undefined;

      const ca = new FabricCAServices(caInfo.url, {
        trustedRoots: caTLSCACerts ? [caTLSCACerts] : [],
        verify: false
      }, caInfo.caName);

      // Get admin identity
      const adminIdentity = await this.wallet!.get('admin');
      if (!adminIdentity) {
        throw new Error('Admin identity not found');
      }

      // Build admin user context
      const provider = this.wallet!.getProviderRegistry().getProvider(adminIdentity.type);
      const adminUser = await provider.getUserContext(adminIdentity, 'admin');

      // Register user
      const secret = await ca.register({
        affiliation: 'org1.department1',
        enrollmentID: userId,
        role: 'client',
        attrs: [{ name: 'role', value: userRole, ecert: true }]
      }, adminUser);

      // Enroll user
      const enrollment = await ca.enroll({
        enrollmentID: userId,
        enrollmentSecret: secret
      });

      // Store in wallet
      const x509Identity = {
        credentials: {
          certificate: enrollment.certificate,
          privateKey: enrollment.key.toBytes()
        },
        mspId: 'Org1MSP',
        type: 'X.509'
      };

      await this.wallet!.put(userId, x509Identity);

      return {
        certificate: enrollment.certificate,
        privateKey: enrollment.key.toBytes()
      };
    } catch (error: any) {
      console.error('Failed to register user:', error.message);
      throw error;
    }
  }

  /**
   * Generate SHA-256 hash of file content
   */
  generateFileHash(buffer: Buffer): string {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  /**
   * Generate transaction hash (for simulation mode)
   */
  private generateTxHash(data: Record<string, any>): string {
    const timestamp = Date.now();
    const dataString = JSON.stringify({ ...data, timestamp, nonce: crypto.randomBytes(16).toString('hex') });
    return '0x' + crypto.createHash('sha256').update(dataString).digest('hex');
  }

  /**
   * Get next block number (for simulation mode)
   */
  private getNextBlockNumber(): number {
    return ++currentBlockNumber;
  }


  /**
   * Record evidence registration on blockchain
   */
  async recordEvidenceRegistration(record: BlockchainEvidenceRecord): Promise<{ txHash: string; blockNumber: number }> {
    if (simulationMode) {
      return this.simulateEvidenceRegistration(record);
    }

    try {
      const metadataJSON = JSON.stringify(record.metadata || {});
      
      const result = await this.contract!.submitTransaction(
        'RegisterEvidence',
        record.evidenceId,
        record.fileHash,
        record.ipfsHash,
        record.metadata?.fileName || '',
        record.metadata?.fileType || '',
        String(record.metadata?.fileSize || 0),
        record.metadata?.caseId || '',
        record.metadata?.description || '',
        record.uploaderId,
        record.metadata?.uploaderName || '',
        metadataJSON
      );

      const evidence = JSON.parse(result.toString());
      const txId = this.gateway!.getIdentity()?.mspId + '_' + Date.now();

      // Store in audit log
      await query(`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        record.uploaderId,
        'BLOCKCHAIN_EVIDENCE_REGISTERED',
        'evidence',
        record.evidenceId,
        JSON.stringify({
          txHash: txId,
          blockNumber: 0, // Will be updated by block listener
          fileHash: record.fileHash,
          ipfsHash: record.ipfsHash,
          timestamp: record.timestamp
        })
      ]);

      console.log(`Evidence registered on blockchain: ${record.evidenceId}`);
      return { txHash: txId, blockNumber: 0 };
    } catch (error: any) {
      console.error('Fabric transaction failed, falling back to simulation:', error.message);
      return this.simulateEvidenceRegistration(record);
    }
  }

  private async simulateEvidenceRegistration(record: BlockchainEvidenceRecord): Promise<{ txHash: string; blockNumber: number }> {
    const txHash = this.generateTxHash({
      type: 'EVIDENCE_REGISTRATION',
      evidenceId: record.evidenceId,
      fileHash: record.fileHash,
      ipfsHash: record.ipfsHash,
      uploaderId: record.uploaderId,
      metadata: record.metadata
    });

    const blockNumber = this.getNextBlockNumber();

    await query(`
      INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      record.uploaderId,
      'BLOCKCHAIN_EVIDENCE_REGISTERED',
      'evidence',
      record.evidenceId,
      JSON.stringify({
        txHash,
        blockNumber,
        fileHash: record.fileHash,
        ipfsHash: record.ipfsHash,
        timestamp: record.timestamp,
        simulationMode: true
      })
    ]);

    console.log(`Evidence registered (simulation): ${txHash} (Block #${blockNumber})`);
    return { txHash, blockNumber };
  }

  /**
   * Record custody event on blockchain
   */
  async recordCustodyEvent(event: BlockchainCustodyEvent): Promise<{ txHash: string; blockNumber: number }> {
    if (simulationMode) {
      return this.simulateCustodyEvent(event);
    }

    try {
      let result;
      
      if (event.eventType === 'TRANSFERRED') {
        result = await this.contract!.submitTransaction(
          'TransferCustody',
          event.evidenceId,
          event.fromUserId || '',
          event.fromUserName || '',
          event.toUserId,
          event.toUserName || '',
          event.reason || ''
        );
      } else if (event.eventType === 'ACCEPTED') {
        result = await this.contract!.submitTransaction(
          'AcceptEvidence',
          event.evidenceId,
          event.toUserId,
          event.toUserName || ''
        );
      } else {
        result = await this.contract!.submitTransaction(
          'UpdateEvidenceStatus',
          event.evidenceId,
          event.eventType,
          event.toUserId,
          event.toUserName || '',
          event.reason || ''
        );
      }

      const txId = this.gateway!.getIdentity()?.mspId + '_' + Date.now();

      await query(`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        event.toUserId,
        `BLOCKCHAIN_${event.eventType}`,
        'evidence',
        event.evidenceId,
        JSON.stringify({
          txHash: txId,
          blockNumber: 0,
          eventType: event.eventType,
          fromUserId: event.fromUserId,
          toUserId: event.toUserId,
          timestamp: event.timestamp,
          reason: event.reason
        })
      ]);

      console.log(`Custody event recorded on blockchain: ${event.evidenceId}`);
      return { txHash: txId, blockNumber: 0 };
    } catch (error: any) {
      console.error('Fabric transaction failed, falling back to simulation:', error.message);
      return this.simulateCustodyEvent(event);
    }
  }

  private async simulateCustodyEvent(event: BlockchainCustodyEvent): Promise<{ txHash: string; blockNumber: number }> {
    const txHash = this.generateTxHash({
      type: 'CUSTODY_EVENT',
      evidenceId: event.evidenceId,
      eventType: event.eventType,
      fromUserId: event.fromUserId,
      toUserId: event.toUserId,
      reason: event.reason
    });

    const blockNumber = this.getNextBlockNumber();

    await query(`
      INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      event.toUserId,
      `BLOCKCHAIN_${event.eventType}`,
      'evidence',
      event.evidenceId,
      JSON.stringify({
        txHash,
        blockNumber,
        eventType: event.eventType,
        fromUserId: event.fromUserId,
        toUserId: event.toUserId,
        timestamp: event.timestamp,
        reason: event.reason,
        simulationMode: true
      })
    ]);

    console.log(`Custody event recorded (simulation): ${txHash} (Block #${blockNumber})`);
    return { txHash, blockNumber };
  }


  /**
   * Record analysis submission on blockchain
   */
  async recordAnalysis(data: {
    evidenceId: string;
    analysisId: string;
    analystId: string;
    analystName?: string;
    reportHash: string;
    reportIpfsHash: string;
    findings?: string;
  }): Promise<{ txHash: string; blockNumber: number }> {
    if (simulationMode) {
      return this.simulateAnalysis(data);
    }

    try {
      const result = await this.contract!.submitTransaction(
        'RecordAnalysis',
        data.analysisId,
        data.evidenceId,
        data.analystId,
        data.analystName || '',
        data.reportHash,
        data.reportIpfsHash,
        data.findings || ''
      );

      const txId = this.gateway!.getIdentity()?.mspId + '_' + Date.now();

      await query(`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        data.analystId,
        'BLOCKCHAIN_ANALYSIS_SUBMITTED',
        'analysis',
        data.analysisId,
        JSON.stringify({
          txHash: txId,
          blockNumber: 0,
          evidenceId: data.evidenceId,
          reportHash: data.reportHash,
          reportIpfsHash: data.reportIpfsHash,
          timestamp: Date.now()
        })
      ]);

      console.log(`Analysis recorded on blockchain: ${data.analysisId}`);
      return { txHash: txId, blockNumber: 0 };
    } catch (error: any) {
      console.error('Fabric transaction failed, falling back to simulation:', error.message);
      return this.simulateAnalysis(data);
    }
  }

  private async simulateAnalysis(data: {
    evidenceId: string;
    analysisId: string;
    analystId: string;
    reportHash: string;
    reportIpfsHash: string;
  }): Promise<{ txHash: string; blockNumber: number }> {
    const txHash = this.generateTxHash({
      type: 'ANALYSIS_SUBMISSION',
      ...data
    });

    const blockNumber = this.getNextBlockNumber();

    await query(`
      INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      data.analystId,
      'BLOCKCHAIN_ANALYSIS_SUBMITTED',
      'analysis',
      data.analysisId,
      JSON.stringify({
        txHash,
        blockNumber,
        evidenceId: data.evidenceId,
        reportHash: data.reportHash,
        reportIpfsHash: data.reportIpfsHash,
        timestamp: Date.now(),
        simulationMode: true
      })
    ]);

    console.log(`Analysis recorded (simulation): ${txHash} (Block #${blockNumber})`);
    return { txHash, blockNumber };
  }

  /**
   * Record 65B certificate generation on blockchain
   */
  async recordCertificate(data: {
    evidenceId: string;
    certificateId: string;
    certificateNumber: string;
    generatedBy: string;
    generatorName?: string;
    pdfIpfsHash: string;
    pdfHash?: string;
  }): Promise<{ txHash: string; blockNumber: number }> {
    if (simulationMode) {
      return this.simulateCertificate(data);
    }

    try {
      const result = await this.contract!.submitTransaction(
        'RecordCertificate',
        data.certificateId,
        data.certificateNumber,
        data.evidenceId,
        data.generatedBy,
        data.generatorName || '',
        data.pdfIpfsHash,
        data.pdfHash || ''
      );

      const txId = this.gateway!.getIdentity()?.mspId + '_' + Date.now();

      await query(`
        INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        data.generatedBy,
        'BLOCKCHAIN_CERTIFICATE_GENERATED',
        'certificate',
        data.certificateId,
        JSON.stringify({
          txHash: txId,
          blockNumber: 0,
          evidenceId: data.evidenceId,
          certificateNumber: data.certificateNumber,
          pdfIpfsHash: data.pdfIpfsHash,
          timestamp: Date.now()
        })
      ]);

      console.log(`Certificate recorded on blockchain: ${data.certificateId}`);
      return { txHash: txId, blockNumber: 0 };
    } catch (error: any) {
      console.error('Fabric transaction failed, falling back to simulation:', error.message);
      return this.simulateCertificate(data);
    }
  }

  private async simulateCertificate(data: {
    evidenceId: string;
    certificateId: string;
    certificateNumber: string;
    generatedBy: string;
    pdfIpfsHash: string;
  }): Promise<{ txHash: string; blockNumber: number }> {
    const txHash = this.generateTxHash({
      type: 'CERTIFICATE_65B_GENERATED',
      ...data
    });

    const blockNumber = this.getNextBlockNumber();

    await query(`
      INSERT INTO audit_logs (user_id, action, resource_type, resource_id, details)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      data.generatedBy,
      'BLOCKCHAIN_CERTIFICATE_GENERATED',
      'certificate',
      data.certificateId,
      JSON.stringify({
        txHash,
        blockNumber,
        evidenceId: data.evidenceId,
        certificateNumber: data.certificateNumber,
        pdfIpfsHash: data.pdfIpfsHash,
        timestamp: Date.now(),
        simulationMode: true
      })
    ]);

    console.log(`Certificate recorded (simulation): ${txHash} (Block #${blockNumber})`);
    return { txHash, blockNumber };
  }


  /**
   * Record access log on blockchain
   */
  async recordAccess(data: {
    evidenceId: string;
    userId: string;
    userName?: string;
    userRole: string;
    action: string;
    ipAddress?: string;
  }): Promise<{ txHash: string; blockNumber: number }> {
    if (simulationMode) {
      const txHash = this.generateTxHash({ type: 'ACCESS_LOG', ...data });
      const blockNumber = this.getNextBlockNumber();
      return { txHash, blockNumber };
    }

    try {
      const result = await this.contract!.submitTransaction(
        'RecordAccess',
        data.evidenceId,
        data.userId,
        data.userName || '',
        data.userRole,
        data.action,
        data.ipAddress || ''
      );

      const txId = this.gateway!.getIdentity()?.mspId + '_' + Date.now();
      return { txHash: txId, blockNumber: 0 };
    } catch (error: any) {
      console.error('Failed to record access:', error.message);
      const txHash = this.generateTxHash({ type: 'ACCESS_LOG', ...data });
      return { txHash, blockNumber: this.getNextBlockNumber() };
    }
  }

  /**
   * Verify evidence hash against blockchain record
   */
  async verifyEvidenceHash(evidenceId: string, fileHash: string): Promise<{
    verified: boolean;
    originalHash?: string;
    txHash?: string;
    blockNumber?: number;
    timestamp?: number;
  }> {
    if (!simulationMode && this.contract) {
      try {
        const result = await this.contract.evaluateTransaction('VerifyEvidence', evidenceId, fileHash);
        const verification = JSON.parse(result.toString());
        return {
          verified: verification.verified,
          originalHash: verification.storedHash,
          txHash: verification.txId,
          blockNumber: 0,
          timestamp: Date.now()
        };
      } catch (error: any) {
        console.error('Fabric verification failed, using database:', error.message);
      }
    }

    // Fallback to database verification
    const result = await query(`
      SELECT details FROM audit_logs 
      WHERE resource_id = $1 AND action = 'BLOCKCHAIN_EVIDENCE_REGISTERED'
      ORDER BY created_at ASC LIMIT 1
    `, [evidenceId]);

    if (result.rows.length === 0) {
      return { verified: false };
    }

    const details = result.rows[0].details;
    const verified = details.fileHash === fileHash;

    return {
      verified,
      originalHash: details.fileHash,
      txHash: details.txHash,
      blockNumber: details.blockNumber,
      timestamp: details.timestamp
    };
  }

  /**
   * Get complete chain of custody from blockchain
   */
  async getChainOfCustody(evidenceId: string): Promise<Array<{
    eventType: string;
    txHash: string;
    blockNumber: number;
    timestamp: number;
    details: Record<string, any>;
  }>> {
    if (!simulationMode && this.contract) {
      try {
        const result = await this.contract.evaluateTransaction('GetCustodyChain', evidenceId);
        const events = JSON.parse(result.toString());
        return events.map((e: any) => ({
          eventType: e.eventType,
          txHash: e.txId,
          blockNumber: 0,
          timestamp: new Date(e.timestamp).getTime(),
          details: e
        }));
      } catch (error: any) {
        console.error('Fabric query failed, using database:', error.message);
      }
    }

    // Fallback to database
    const result = await query(`
      SELECT action, details, created_at FROM audit_logs 
      WHERE resource_id = $1 AND action LIKE 'BLOCKCHAIN_%'
      ORDER BY created_at ASC
    `, [evidenceId]);

    return result.rows.map(row => ({
      eventType: row.action.replace('BLOCKCHAIN_', ''),
      txHash: row.details.txHash,
      blockNumber: row.details.blockNumber,
      timestamp: row.details.timestamp || new Date(row.created_at).getTime(),
      details: row.details
    }));
  }

  /**
   * Get evidence history from blockchain
   */
  async getEvidenceHistory(evidenceId: string): Promise<any[]> {
    if (!simulationMode && this.contract) {
      try {
        const result = await this.contract.evaluateTransaction('GetEvidenceHistory', evidenceId);
        return JSON.parse(result.toString());
      } catch (error: any) {
        console.error('Fabric query failed:', error.message);
      }
    }

    // Fallback to database
    const result = await query(`
      SELECT action, details, created_at FROM audit_logs 
      WHERE resource_id = $1
      ORDER BY created_at ASC
    `, [evidenceId]);

    return result.rows.map(row => ({
      action: row.action,
      timestamp: row.created_at,
      details: row.details
    }));
  }

  /**
   * Get network status
   */
  getNetworkStatus(): { 
    connected: boolean; 
    currentBlock: number; 
    networkName: string;
    simulationMode: boolean;
    connectionError: string | null;
  } {
    return {
      connected: this.connected,
      currentBlock: currentBlockNumber,
      networkName: simulationMode 
        ? 'ChainGuard Private Network (Simulation Mode)' 
        : 'ChainGuard Hyperledger Fabric Network',
      simulationMode,
      connectionError: this.connectionError
    };
  }

  /**
   * Disconnect from network
   */
  async disconnect(): Promise<void> {
    if (this.gateway) {
      this.gateway.disconnect();
      this.gateway = null;
      this.network = null;
      this.contract = null;
      this.connected = false;
      console.log('Disconnected from Fabric network');
    }
  }

  /**
   * Reconnect to network
   */
  async reconnect(): Promise<void> {
    await this.disconnect();
    await this.initializeNetwork();
  }
}

export const blockchainService = new BlockchainService();
