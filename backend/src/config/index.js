require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  db: {
    // Database connection is handled via DATABASE_URL in src/db/index.js
    // Using Neon Cloud PostgreSQL connection string
    connectionString: process.env.DATABASE_URL,
  },
  
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
  },
  
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  
  session: {
    secret: process.env.SESSION_SECRET || 'your-super-secret-session-key-change-in-production',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
  },
  
  ai: {
    apiKey: process.env.AI_API_KEY,
    model: process.env.AI_MODEL || 'llama-3.1-8b-instruct',
    apiUrl: process.env.AI_API_URL || 'https://api.openai.com/v1/chat/completions',
  },
  
  upload: {
    dir: process.env.UPLOAD_DIR || './uploads',
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760, // 10MB
  },
  
  payment: {
    stripeSecretKey: process.env.STRIPE_SECRET_KEY,
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    issueResolutionFee: 500, // INR
    applicationFee: 2000, // INR
  },
};


