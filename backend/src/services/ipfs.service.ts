import { config } from '../config/index.js';
import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import axios from 'axios';

interface PinataResponse {
  IpfsHash: string;
  PinSize: number;
  Timestamp: string;
}

interface PinataMetadata {
  name: string;
  keyvalues: Record<string, string>;
}

export class IPFSService {
  private apiKey: string;
  private apiSecret: string;
  private jwt: string;
  private gateway: string;

  constructor() {
    this.apiKey = config.pinata.apiKey;
    this.apiSecret = config.pinata.apiSecret;
    this.jwt = config.pinata.jwt;
    this.gateway = config.pinata.gateway;
  }

  async uploadFile(filePath: string, metadata: PinataMetadata): Promise<PinataResponse> {
    const maxRetries = 3;
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`IPFS upload attempt ${attempt}/${maxRetries} for file: ${path.basename(filePath)}`);
        
        const formData = new FormData();
        
        const fileStream = fs.createReadStream(filePath);
        formData.append('file', fileStream);
        
        const pinataMetadata = JSON.stringify({
          name: metadata.name,
          keyvalues: metadata.keyvalues
        });
        formData.append('pinataMetadata', pinataMetadata);

        const pinataOptions = JSON.stringify({
          cidVersion: 1
        });
        formData.append('pinataOptions', pinataOptions);

        const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
          headers: {
            'Authorization': `Bearer ${this.jwt}`,
            ...formData.getHeaders()
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          timeout: 60000 // 60 second timeout
        });

        console.log('IPFS upload successful:', response.data.IpfsHash);
        return response.data;
      } catch (error: any) {
        lastError = error;
        console.error(`IPFS upload attempt ${attempt} failed:`, error.response?.data || error.message);
        
        if (attempt < maxRetries) {
          const delay = attempt * 2000; // Exponential backoff: 2s, 4s, 6s
          console.log(`Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`Failed to upload to IPFS after ${maxRetries} attempts: ${lastError.response?.data?.error || lastError.message}`);
  }

  async uploadBuffer(buffer: Buffer, filename: string, metadata: PinataMetadata): Promise<PinataResponse> {
    try {
      const formData = new FormData();
      
      formData.append('file', buffer, { filename });
      
      const pinataMetadata = JSON.stringify({
        name: metadata.name,
        keyvalues: metadata.keyvalues
      });
      formData.append('pinataMetadata', pinataMetadata);

      const pinataOptions = JSON.stringify({
        cidVersion: 1
      });
      formData.append('pinataOptions', pinataOptions);

      const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
        headers: {
          'Authorization': `Bearer ${this.jwt}`,
          ...formData.getHeaders()
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });

      console.log('IPFS buffer upload successful:', response.data.IpfsHash);
      return response.data;
    } catch (error: any) {
      console.error('IPFS buffer upload error:', error.response?.data || error.message);
      throw new Error(`Failed to upload to IPFS: ${error.response?.data?.error || error.message}`);
    }
  }

  async uploadJSON(data: Record<string, any>, metadata: PinataMetadata): Promise<PinataResponse> {
    try {
      const response = await axios.post('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
        pinataContent: data,
        pinataMetadata: {
          name: metadata.name,
          keyvalues: metadata.keyvalues
        },
        pinataOptions: {
          cidVersion: 1
        }
      }, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.jwt}`
        }
      });

      return response.data;
    } catch (error: any) {
      console.error('IPFS JSON upload error:', error.response?.data || error.message);
      throw new Error(`Failed to upload JSON to IPFS: ${error.response?.data?.error || error.message}`);
    }
  }

  async getFile(ipfsHash: string): Promise<Buffer> {
    const response = await fetch(`${this.gateway}/${ipfsHash}`);
    
    if (!response.ok) {
      throw new Error(`Failed to retrieve file from IPFS: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  async getJSON(ipfsHash: string): Promise<Record<string, any>> {
    const response = await fetch(`${this.gateway}/${ipfsHash}`);
    
    if (!response.ok) {
      throw new Error(`Failed to retrieve JSON from IPFS: ${response.statusText}`);
    }

    return response.json();
  }

  getGatewayUrl(ipfsHash: string): string {
    return `${this.gateway}/${ipfsHash}`;
  }

  async unpin(ipfsHash: string): Promise<void> {
    const response = await fetch(`https://api.pinata.cloud/pinning/unpin/${ipfsHash}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${this.jwt}`
      }
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to unpin from IPFS: ${error}`);
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      const response = await fetch('https://api.pinata.cloud/data/testAuthentication', {
        headers: {
          'Authorization': `Bearer ${this.jwt}`
        }
      });
      return response.ok;
    } catch {
      return false;
    }
  }
}

export const ipfsService = new IPFSService();
