# Unified University Application Portal (UAP)
[![Frontend](https://img.shields.io/badge/Frontend-Vercel-black)](https://unified-university-application-port.vercel.app/)
[![Backend](https://img.shields.io/badge/Backend-Render-blue)](https://unified-university-application-portal.onrender.com)


Live demo link :https://unified-university-application-port.vercel.app/


A comprehensive platform where students can apply to multiple universities, upload documents, and track their application progress, while admins manage applications with a two-level verification system (AI + Manual).

## Features

### Student Features
- **User Registration & Authentication**: Secure login/registration system
- **Browse Universities & Programs**: Explore available programs from different universities
- **Application Management**: Create, edit, and submit applications
- **Document Upload**: Upload required documents with drag-and-drop support
- **AI-Powered Extraction**: Automatic data extraction from uploaded documents
- **Application Tracking**: Real-time status updates on application progress
- **Issue Resolution**: View and respond to admin-raised issues
- **Support Tickets**: Create and manage support tickets
- **Payment Integration**: Handle issue resolution fees and application fees

### Admin Features
- **Admin Dashboard**: Overview of all applications and statistics
- **Application Management**: View, verify, and manage all student applications
- **Two-Level Verification**:
  - Level 1: AI-powered automatic verification (document quality, eligibility checks)
  - Level 2: Manual admin verification with approval/rejection
- **Document Verification**: Review and verify uploaded documents
- **Issue Management**: Raise issues with specific comments and requirements
- **Analytics & Reporting**: View metrics, trends, and acceptance statistics
- **University & Program Management**: Configure universities, programs, required documents, and eligibility criteria
- **Support Ticket Management**: Handle and respond to student support tickets

## Tech Stack

### Backend
- **Node.js** with Express.js
- **Neon Cloud PostgreSQL** for database (cloud-hosted, no local installation needed)
- **Redis** for session management (optional)
- **JWT** for authentication
- **Multer** for file uploads
- **AI/LLM Integration** for document extraction (OpenAI-compatible API or local LLM)

### Frontend
- **Next.js 14** with App Router
- **React 18**
- **Tailwind CSS** for styling
- **Zustand** for state management
- **Axios** for API calls
- **React Hook Form** for form management

## Project Structure

```
UAP/
├── backend/
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── controllers/     # Request handlers
│   │   ├── db/              # Database setup and migrations
│   │   ├── middleware/      # Authentication, error handling
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   └── server.js        # Entry point
│   ├── uploads/             # Uploaded documents (gitignored)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/             # Next.js app router pages
│   │   ├── components/      # React components
│   │   ├── lib/             # Utilities and API client
│   │   └── store/           # State management
│   └── package.json
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- **Neon Cloud PostgreSQL** (no local installation needed)
- Redis (optional, for session management)

### 1. Clone and Install Dependencies

```bash
# Install root dependencies
npm install

# Install all dependencies (root, backend, frontend)
npm run install:all
```

### 2. Database Setup (Neon Cloud PostgreSQL)

This project uses **Neon Cloud PostgreSQL**. No local PostgreSQL installation is required.

#### Configure Environment Variables

#### Backend (.env)

Create `backend/.env` file with the following configuration:

```env
# Database Configuration - Neon Cloud PostgreSQL
DATABASE_URL=postgresql://neondb_owner:npg_qEpe4siaKy9R@ep-crimson-unit-a4nhkd1x-pooler.us-east-1.aws.neon.tech/uap_db?sslmode=require&channel_binding=require

# Server Configuration
PORT=3001
NODE_ENV=development

# Redis (optional)
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Session
SESSION_SECRET=your-super-secret-session-key-change-in-production

# AI/LLM (optional - uses fallback if not configured)
AI_API_KEY=your-ai-api-key-here
AI_MODEL=llama-3.1-8b-instruct
AI_API_URL=https://api.openai.com/v1/chat/completions

# File Upload
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760

# Payment (Stripe example)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
```

#### Frontend (.env.local)

Copy `frontend/.env.local.example` to `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 4. Run Database Migrations

```bash
cd backend
npm run migrate
```

This will:
- Create all database tables
- Set up triggers and indexes
- Create a default admin user (email: `admin@uap.com`, password: `admin123`)

### 5. Start Development Servers

#### Option 1: Run Both (Recommended)

```bash
# From root directory
npm run dev
```

#### Option 2: Run Separately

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
- **Health Check**: http://localhost:3001/health

### Default Credentials

- **Admin**: 
  - Email: `admin@uap.com`
  - Password: `admin123`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user (protected)

### Universities & Programs
- `GET /api/universities` - List all universities
- `GET /api/universities/:id` - Get university details
- `GET /api/universities/:id/programs` - Get university programs
- `GET /api/programs/:id` - Get program details

### Applications (Student)
- `POST /api/applications` - Create application
- `GET /api/applications/my` - Get student's applications
- `GET /api/applications/:id` - Get application details
- `PUT /api/applications/:id` - Update application
- `POST /api/applications/:id/submit` - Submit application

### Applications (Admin)
- `GET /api/applications` - List all applications (with filters)
- `PUT /api/applications/:id/status` - Update application status
- `POST /api/applications/:id/issues` - Raise issue

### Documents
- `POST /api/applications/:applicationId/documents` - Upload document
- `GET /api/applications/:applicationId/documents` - List documents
- `GET /api/documents/:id` - Get document details
- `GET /api/documents/:id/download` - Download document
- `POST /api/documents/:id/confirm` - Confirm extracted data
- `PUT /api/documents/:id/status` - Update document status (admin)

### Payments
- `POST /api/payments/intent` - Create payment intent
- `POST /api/payments/confirm` - Confirm payment
- `GET /api/payments/history` - Get payment history

### Support Tickets
- `POST /api/tickets` - Create ticket
- `GET /api/tickets/my` - Get student's tickets
- `GET /api/tickets` - List all tickets (admin)
- `GET /api/tickets/:id` - Get ticket details
- `POST /api/tickets/:id/messages` - Add message to ticket
- `PUT /api/tickets/:id/status` - Update ticket status

### Admin Management
- `POST /api/admin/universities` - Create university
- `POST /api/admin/programs` - Create program
- `POST /api/admin/programs/:programId/documents` - Add required document
- `POST /api/admin/programs/:programId/eligibility` - Add eligibility criterion

### Analytics (Admin)
- `GET /api/admin/analytics/dashboard` - Dashboard statistics
- `GET /api/admin/analytics/trends` - Application trends

## Application Status Flow

```
DRAFT → SUBMITTED → AI_VERIFYING → AI_VERIFIED/AI_FLAGGED → VERIFYING → VERIFIED → PAYMENT_PENDING → PAYMENT_RECEIVED → COMPLETED
                                                                                      ↑
                                                                           ISSUE_RAISED → (after payment & resubmission)
                                                                                      ↓
                                                                                REJECTED
```

## Document Status Flow

```
UPLOADED → PROCESSING → AI_EXTRACTING → EXTRACTED → STUDENT_CONFIRMED → VERIFIED
                                                           ↓
                                                    ISSUE_RAISED
                                                           ↓
                                                    REJECTED
```

## Payment System

### Three-Tier Payment Model

1. **Free Tier**
   - Application form submission
   - Document upload
   - Basic status tracking

2. **Issue Resolution Fee** (₹500)
   - Required when admin raises an issue
   - Unlocks detailed comments and modification requirements
   - Allows application resubmission

3. **Application Fee** (₹2000)
   - Required after verification
   - Moves application to final submission (PAYMENT_RECEIVED)

## AI Document Processing

The system uses AI to:
- Extract text from PDFs and images
- Parse structured data (names, dates, numbers, etc.)
- Verify document authenticity
- Check eligibility criteria compliance
- Flag potential issues for admin review

Currently configured to use OpenAI-compatible APIs or falls back to regex-based extraction if API is not configured.

## Security Features

- JWT-based authentication
- Role-based access control (RBAC)
- Password hashing with bcrypt
- File upload validation
- SQL injection protection (parameterized queries)
- CORS configuration
- Input validation and sanitization

## Development Notes

- The AI extraction runs asynchronously after document upload
- File uploads are stored in `backend/uploads/`
- Session management can use Redis (optional) or in-memory storage
- Payment integration is set up for Stripe but can be adapted for other providers

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong, unique secrets for JWT and sessions
3. Configure proper database connection pooling
4. Set up Redis for session management
5. Configure proper CORS origins
6. Set up file storage (consider cloud storage like S3)
7. Enable HTTPS
8. Set up proper logging and monitoring
9. Configure rate limiting
10. Set up backup strategy for database

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License

## Support

For issues and questions, please create a support ticket in the application or open an issue in the repository.


