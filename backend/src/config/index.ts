import dotenv from 'dotenv';

dotenv.config();

export const config = {
  server: {
    port: parseInt(process.env.PORT || '3001', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
  database: {
    url: process.env.DATABASE_URL!,
    host: process.env.DB_HOST!,
    port: parseInt(process.env.DB_PORT || '5432', 10),
    name: process.env.DB_NAME!,
    user: process.env.DB_USER!,
    password: process.env.DB_PASSWORD!,
    ssl: process.env.DB_SSL === 'true',
  },
  jwt: {
    secret: process.env.JWT_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  pinata: {
    apiKey: process.env.PINATA_API_KEY!,
    apiSecret: process.env.PINATA_API_SECRET!,
    jwt: process.env.PINATA_JWT!,
    gateway: process.env.PINATA_GATEWAY || 'https://gateway.pinata.cloud/ipfs',
  },
  fabric: {
    networkName: process.env.FABRIC_NETWORK_NAME || 'chainguard-network',
    channelName: process.env.FABRIC_CHANNEL_NAME || 'evidence-channel',
    chaincodeName: process.env.FABRIC_CHAINCODE_NAME || 'evidence-chaincode',
    mspId: process.env.FABRIC_MSP_ID || 'Org1MSP',
    walletPath: process.env.FABRIC_WALLET_PATH || './wallet',
    connectionProfile: process.env.FABRIC_CONNECTION_PROFILE || './fabric/connection-profile.json',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:8080',
  },
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '500000000', 10),
    uploadDir: process.env.UPLOAD_DIR || './uploads',
  },
};
