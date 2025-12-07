# Quick Start Guide

## Prerequisites Installation

1. **Install Node.js** (v18+)
   - Download from https://nodejs.org/
   - Verify: `node --version`

2. **Install PostgreSQL** (v14+)
   - Windows: https://www.postgresql.org/download/windows/
   - Mac: `brew install postgresql`
   - Linux: `sudo apt-get install postgresql postgresql-contrib`
   - Verify: `psql --version`

3. **Install Redis** (Optional, for session management)
   - Windows: https://github.com/microsoftarchive/redis/releases
   - Mac: `brew install redis`
   - Linux: `sudo apt-get install redis-server`

## Setup Steps

### 1. Install Dependencies

```bash
# From project root
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

Or use the convenience script:
```bash
npm run install:all
```

### 2. Create Database

```bash
# Create PostgreSQL database
createdb uap_db

# Or using psql
psql -U postgres
CREATE DATABASE uap_db;
\q
```

### 3. Configure Environment

#### Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your database credentials
```

Minimum required settings in `backend/.env`:
```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=uap_db
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=change-this-in-production
SESSION_SECRET=change-this-in-production
```

#### Frontend
```bash
cd frontend
cp .env.local.example .env.local
# Edit .env.local if backend runs on different port
```

### 4. Run Database Migrations

```bash
cd backend
npm run migrate
```

This creates:
- All database tables
- Default admin user (email: `admin@uap.com`, password: `admin123`)

### 5. Start the Application

#### Option A: Run Both Servers (Recommended)
```bash
# From project root
npm run dev
```

#### Option B: Run Separately
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

### 6. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Health Check**: http://localhost:3001/health

## First Steps

### As Admin

1. Login with:
   - Email: `admin@uap.com`
   - Password: `admin123`

2. Create a University:
   - Go to "Manage Universities"
   - Add a new university (e.g., "Indian Institute of Technology", code: "IIT")

3. Create a Program:
   - Select the university
   - Add a program (e.g., "M.Tech - Computer Science", code: "M.TECH-CSE")

4. Configure Required Documents:
   - Add required documents for the program:
     - Aadhar Card
     - 10th Marksheet
     - 12th Marksheet
     - Driver License (optional)

5. Set Eligibility Criteria:
   - Add criteria like minimum percentage requirements

### As Student

1. Register a new account at http://localhost:3000/login

2. Browse Universities:
   - Go to "Universities" section
   - Select a university
   - View available programs

3. Create Application:
   - Click "Apply Now" on a program
   - Fill in the application form
   - Submit the form

4. Upload Documents:
   - Go to "My Applications"
   - Open your application
   - Upload required documents
   - Confirm extracted data (if AI extraction is enabled)

5. Submit Application:
   - Review all information
   - Click "Submit Application"
   - Application moves to verification queue

### Testing the Flow

1. **Student submits application** → Status: SUBMITTED
2. **AI verification runs** → Status: AI_VERIFIED or AI_FLAGGED
3. **Admin reviews** → Can verify or raise issues
4. **If issue raised** → Student pays issue resolution fee
5. **Student fixes and resubmits** → Re-enters verification
6. **Admin verifies** → Status: VERIFIED
7. **Student pays application fee** → Status: PAYMENT_RECEIVED

## Troubleshooting

### Database Connection Error
- Verify PostgreSQL is running: `pg_isready`
- Check database credentials in `.env`
- Ensure database `uap_db` exists

### Port Already in Use
- Backend default: 3001
- Frontend default: 3000
- Change ports in `.env` files if needed

### File Upload Issues
- Ensure `backend/uploads/` directory exists
- Check file size limits in `.env`
- Verify file types are allowed (PDF, images)

### AI Extraction Not Working
- AI service is optional - falls back to regex extraction
- To enable AI: Add `AI_API_KEY` to `backend/.env`
- Currently supports OpenAI-compatible APIs

### Authentication Issues
- Clear browser localStorage
- Check JWT_SECRET in backend `.env`
- Verify token expiration settings

## Next Steps

1. **Configure AI Service** (Optional)
   - Add OpenAI API key or configure local LLM
   - Update `AI_API_URL` in backend `.env`

2. **Set Up Payment Gateway**
   - Configure Stripe keys in backend `.env`
   - Or integrate another payment provider

3. **Production Deployment**
   - Use environment-specific `.env` files
   - Set strong secrets
   - Enable HTTPS
   - Configure database backups
   - Set up monitoring

4. **Customize**
   - Add more document types
   - Configure eligibility criteria per program
   - Customize UI themes
   - Add email notifications

## Support

For issues:
1. Check the logs in terminal
2. Review error messages in browser console
3. Check database connection
4. Verify all environment variables are set
5. Create a support ticket in the application

