import PDFDocument from 'pdfkit';
import { query } from '../config/database.js';
import { ipfsService } from './ipfs.service.js';
import { blockchainService } from './blockchain.service.js';
import { v4 as uuidv4 } from 'uuid';

interface Certificate65BData {
  evidenceId: string;
  certifierName: string;
  certifierDesignation: string;
  organization: string;
  computerDetails: string;
  periodOfOperation: string;
  generatedBy: string;
}

interface EvidenceDetails {
  id: string;
  evidence_number: string;
  file_hash: string;
  ipfs_hash: string;
  original_filename: string;
  file_size: number;
  mime_type: string;
  description: string;
  collected_at: Date;
  collected_by: string;
  blockchain_tx_hash: string;
  blockchain_block_number: number;
  case_number: string;
  case_title: string;
}

export class CertificateService {
  
  /**
   * Generate Section 65B Certificate PDF
   * As per Indian Evidence Act, 1872
   */
  async generate65BCertificate(data: Certificate65BData): Promise<{
    certificateId: string;
    certificateNumber: string;
    pdfBuffer: Buffer;
    ipfsHash: string;
    txHash: string;
    blockNumber: number;
  }> {
    // Fetch evidence details
    const evidenceResult = await query(`
      SELECT e.*, c.case_number, c.title as case_title
      FROM evidence e
      JOIN cases c ON e.case_id = c.id
      WHERE e.id = $1
    `, [data.evidenceId]);

    if (evidenceResult.rows.length === 0) {
      throw new Error('Evidence not found');
    }

    const evidence: EvidenceDetails = evidenceResult.rows[0];

    // Generate certificate number
    const certificateNumber = `65B-${new Date().getFullYear()}-${uuidv4().substring(0, 8).toUpperCase()}`;
    const certificateId = uuidv4();

    // Get blockchain verification data
    const chainOfCustody = await blockchainService.getChainOfCustody(data.evidenceId);

    // Generate PDF
    const pdfBuffer = await this.createCertificatePDF({
      certificateNumber,
      evidence,
      certifierName: data.certifierName,
      certifierDesignation: data.certifierDesignation,
      organization: data.organization,
      computerDetails: data.computerDetails,
      periodOfOperation: data.periodOfOperation,
      chainOfCustody
    });

    // Upload PDF to IPFS
    const ipfsResult = await ipfsService.uploadBuffer(pdfBuffer, `${certificateNumber}.pdf`, {
      name: `Section 65B Certificate - ${certificateNumber}`,
      keyvalues: {
        type: 'certificate_65b',
        evidenceId: data.evidenceId,
        certificateNumber
      }
    });

    // Record on blockchain
    const blockchainResult = await blockchainService.recordCertificate({
      evidenceId: data.evidenceId,
      certificateId,
      certificateNumber,
      generatedBy: data.generatedBy,
      pdfIpfsHash: ipfsResult.IpfsHash
    });

    // Store in database
    await query(`
      INSERT INTO certificates_65b (
        id, evidence_id, generated_by, certificate_number,
        certifier_name, certifier_designation, organization,
        computer_details, period_of_operation, pdf_ipfs_hash, blockchain_tx_hash
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    `, [
      certificateId,
      data.evidenceId,
      data.generatedBy,
      certificateNumber,
      data.certifierName,
      data.certifierDesignation,
      data.organization,
      data.computerDetails,
      data.periodOfOperation,
      ipfsResult.IpfsHash,
      blockchainResult.txHash
    ]);

    return {
      certificateId,
      certificateNumber,
      pdfBuffer,
      ipfsHash: ipfsResult.IpfsHash,
      txHash: blockchainResult.txHash,
      blockNumber: blockchainResult.blockNumber
    };
  }

  private async createCertificatePDF(data: {
    certificateNumber: string;
    evidence: EvidenceDetails;
    certifierName: string;
    certifierDesignation: string;
    organization: string;
    computerDetails: string;
    periodOfOperation: string;
    chainOfCustody: any[];
  }): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const currentDate = new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });

      // Header
      doc.fontSize(10).text('Annexure-C', { align: 'right' });
      doc.moveDown(2);

      // Title
      doc.fontSize(14).font('Helvetica-Bold')
        .text('CERTIFICATE UNDER SECTION 65B OF INDIAN EVIDENCE', { align: 'center' });
      doc.fontSize(12).text('ACT, 1872', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(11).font('Helvetica')
        .text('(Authenticity of Electronic Records)', { align: 'center' });
      doc.moveDown(2);

      // Paragraph 1
      doc.fontSize(10).font('Helvetica');
      doc.text(`I, ${data.certifierName}, state that I am employed in ${data.organization} as ${data.certifierDesignation}.`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(1.5);

      // Paragraph 2
      doc.text(`2.    I state that being employed in ${data.organization}, I have personally supervised in preparation on the following electronic records as noted below, through computer terminals in my/our office, by me/our staff under my direct supervision.`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(1);

      // Evidence details
      doc.text(`    a. A digital evidence file bearing Evidence Number: ${data.evidence.evidence_number} containing true copy of all electronic records pertaining to Case Number: ${data.evidence.case_number}, original of which are available in our computers. The hash value of the contents of the digital evidence is:`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(0.5);
      doc.font('Courier').fontSize(8)
        .text(`       SHA-256: ${data.evidence.file_hash}`, { lineGap: 2 });
      doc.moveDown(0.5);
      doc.font('Helvetica').fontSize(10)
        .text(`       IPFS Hash: ${data.evidence.ipfs_hash}`, { lineGap: 2 });
      doc.moveDown(0.5);
      doc.text(`       Blockchain Transaction: ${data.evidence.blockchain_tx_hash || 'Pending'}`, { lineGap: 2 });
      doc.text(`       Block Number: ${data.evidence.blockchain_block_number || 'Pending'}`, { lineGap: 2 });
      doc.moveDown(1);

      // File details
      doc.font('Helvetica').fontSize(10);
      doc.text(`    b. File Details:`, { lineGap: 4 });
      doc.text(`       Original Filename: ${data.evidence.original_filename}`, { lineGap: 2 });
      doc.text(`       File Size: ${(data.evidence.file_size / 1024 / 1024).toFixed(2)} MB`, { lineGap: 2 });
      doc.text(`       MIME Type: ${data.evidence.mime_type}`, { lineGap: 2 });
      doc.text(`       Collected By: ${data.evidence.collected_by}`, { lineGap: 2 });
      doc.text(`       Collection Date: ${new Date(data.evidence.collected_at).toLocaleDateString('en-IN')}`, { lineGap: 2 });
      doc.moveDown(1.5);

      // Note about hash
      doc.fontSize(9).font('Helvetica-Oblique')
        .text('(Please note that print out of an electronic records stored in a computer is also an electronic record) (Furnishing the hash value of the contents of the record furnished is not compulsory but desirable in the certificate)', {
          align: 'justify',
          lineGap: 3
        });
      doc.moveDown(1.5);

      // Paragraph 3
      doc.fontSize(10).font('Helvetica');
      doc.text(`3.    I further state that all the electronic records contained in digital media / print outs as noted in para 2 above are true copies made of the original electronic records maintained in our computers, in our establishment and the same have been produced using the computers in our establishment under my command identifiable as noted below:-`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(1);

      doc.text(`    a. Computer no./Computer series/Server no.: ${data.computerDetails}`, { lineGap: 4 });
      doc.moveDown(1.5);

      // Paragraph 4
      doc.fontSize(9).text(`(Section 65B (4b) requires that the certificate should "give such particular of any device involved in the production of that electronic record as may be appropriate for the purpose of showing that the electronic record was produced by the computer" and also "describing the manner in which the electronic records were produced")`, {
        align: 'justify',
        lineGap: 3
      });
      doc.moveDown(1);

      doc.fontSize(10);
      doc.text(`4.    In respect of the records provided above and the Information contained therein, it is further certified that:-`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(0.5);

      doc.text(`    a. The computer output containing the information was produced by our computers during the period ${data.periodOfOperation} over which computer was used regularly to store and/ or process information for the purposes of any activities regularly carried on over that period by our authorized employees.`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(0.5);

      doc.text(`    b. During the said period the information of the kind contained in the electronic record or of the kind from which the information so contained is derived was regularly fed into the computer in the ordinary course of the said activities.`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(0.5);

      doc.text(`    c. Throughout the material part of the said period, the computer was operating properly. In respect of period in which computer was not operating properly/ was out of operation, it was not such as to affect the electronic record or the accuracy of its contents.`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(0.5);

      doc.text(`    d. The information contained in the electronic record reproduces or is derived from such information fed into computer in ordinary course of said activities.`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(1.5);

      // Paragraph 5
      doc.text(`5.    This is stated to the best of my knowledge and belief.`, {
        align: 'justify',
        lineGap: 4
      });
      doc.moveDown(2);

      // Blockchain verification section
      doc.fontSize(11).font('Helvetica-Bold')
        .text('BLOCKCHAIN VERIFICATION', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(9).font('Helvetica');
      doc.text(`This certificate has been recorded on the ChainGuard blockchain network.`, { lineGap: 3 });
      doc.text(`Certificate Number: ${data.certificateNumber}`, { lineGap: 2 });
      doc.text(`Generated on: ${currentDate}`, { lineGap: 2 });
      
      if (data.chainOfCustody.length > 0) {
        doc.moveDown(0.5);
        doc.text('Chain of Custody Events:', { lineGap: 2 });
        data.chainOfCustody.slice(0, 5).forEach((event, index) => {
          doc.text(`  ${index + 1}. ${event.eventType} - Block #${event.blockNumber}`, { lineGap: 2 });
        });
      }
      doc.moveDown(2);

      // Signature section
      doc.fontSize(10);
      doc.text(`Place: ............................`, { lineGap: 4 });
      doc.text(`Date: ${currentDate}`, { lineGap: 4 });
      doc.moveDown(2);

      doc.text('', { align: 'right' });
      doc.text('Signature', { align: 'right' });
      doc.moveDown(0.5);
      doc.text(`Name: ${data.certifierName}`, { align: 'right' });
      doc.text(`Designation: ${data.certifierDesignation}`, { align: 'right' });
      doc.text('(with seal preferably)', { align: 'right' });
      doc.moveDown(2);

      // Footer
      doc.fontSize(8).font('Helvetica-Oblique')
        .text('(The marked text is only for guidance in making the certificate)', { align: 'center' });
      doc.moveDown(0.5);
      doc.text(`Generated by ChainGuard Evidence Management System - Certificate #${data.certificateNumber}`, { align: 'center' });

      doc.end();
    });
  }

  /**
   * Get certificate by ID
   */
  async getCertificate(certificateId: string) {
    const result = await query(`
      SELECT c.*, e.evidence_number, e.file_hash, e.ipfs_hash,
             u.name as generated_by_name
      FROM certificates_65b c
      JOIN evidence e ON c.evidence_id = e.id
      JOIN users u ON c.generated_by = u.id
      WHERE c.id = $1
    `, [certificateId]);

    return result.rows[0] || null;
  }

  /**
   * Get certificates for evidence
   */
  async getCertificatesForEvidence(evidenceId: string) {
    const result = await query(`
      SELECT c.*, u.name as generated_by_name
      FROM certificates_65b c
      JOIN users u ON c.generated_by = u.id
      WHERE c.evidence_id = $1
      ORDER BY c.generated_at DESC
    `, [evidenceId]);

    return result.rows;
  }
}

export const certificateService = new CertificateService();
