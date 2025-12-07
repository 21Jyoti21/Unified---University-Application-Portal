# Database Setup Guide - Neon Cloud PostgreSQL

This project is configured to use **Neon Cloud PostgreSQL**. All database connections are made to the cloud database, not local PostgreSQL.

## Quick Setup

### 1. Update your `.env` file

**IMPORTANT:** Make sure your `backend/.env` file contains the Neon connection string:

```env
# Database Configuration - Neon Cloud PostgreSQL
DATABASE_URL=postgresql://neondb_owner:npg_qEpe4siaKy9R@ep-crimson-unit-a4nhkd1x-pooler.us-east-1.aws.neon.tech/uap_db?sslmode=require&channel_binding=require

# Server Configuration
PORT=3001
NODE_ENV=development

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Session Configuration
SESSION_SECRET=your-super-secret-session-key-change-in-production

# AI Service Configuration (optional)
AI_API_KEY=your-ai-api-key
AI_MODEL=llama-3.1-8b-instruct
AI_API_URL=https://api.openai.com/v1/chat/completions

# Upload Configuration
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760

# Payment Configuration (optional)
STRIPE_SECRET_KEY=your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=your-stripe-webhook-secret

# Redis (optional)
REDIS_HOST=localhost
REDIS_PORT=6379
```

### 2. Verify Database Connection

Test your Neon database connection:

```bash
cd backend
npm run verify-db
```

This will:
- ✅ Check if DATABASE_URL is set
- ✅ Test the database connection
- ✅ List existing tables
- ✅ Show default users

### 3. Run Database Migrations

If tables don't exist yet, run migrations to create them:

```bash
npm run migrate
```

This will:
- Create all necessary database tables
- Insert default admin user (email: `admin@uap.com`, password: `admin123`)
- Insert default student user (email: `22ucs096@lnmiit.ac.in`, password: `909090`)
- Seed sample IITs and programs with eligibility criteria

### 4. Start the Server

```bash
npm run dev
```

You should see:
```
Database connected successfully at [timestamp]
🚀 Server running on port 3001
```

## Connection String Format

The `DATABASE_URL` follows this format:
```
postgresql://[user]:[password]@[host]:[port]/[database]?[parameters]
```

**Current Neon Connection String:**
```
postgresql://neondb_owner:npg_qEpe4siaKy9R@ep-crimson-unit-a4nhkd1x-pooler.us-east-1.aws.neon.tech/uap_db?sslmode=require&channel_binding=require
```

For Neon, the connection string includes:
- `sslmode=require` - Enables SSL connection
- `channel_binding=require` - Additional security requirement

**Note:** This project is configured to use Neon Cloud PostgreSQL only. Local PostgreSQL is not supported.

## Troubleshooting

### Connection Timeout
If you experience connection timeouts, the connection timeout has been increased to 10 seconds for cloud connections.

### SSL Errors
The configuration automatically enables SSL for Neon connections. If you encounter SSL errors, ensure your connection string includes `sslmode=require`.

### Migration Errors
If migrations fail, ensure:
1. The database exists in Neon
2. The connection string is correct
3. The user has proper permissions to create tables

