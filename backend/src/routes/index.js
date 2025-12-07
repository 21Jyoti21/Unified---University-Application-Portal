const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../config');

const router = express.Router();

// Ensure upload directory exists
const uploadDir = config.upload.dir;
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: config.upload.maxFileSize,
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/jpg',
    ];
    
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF and images are allowed.'));
    }
  },
});

// Controllers
const authController = require('../controllers/authController');
const applicationController = require('../controllers/applicationController');
const documentController = require('../controllers/documentController');
const universityController = require('../controllers/universityController');
const paymentController = require('../controllers/paymentController');
const ticketController = require('../controllers/ticketController');
const analyticsController = require('../controllers/analyticsController');
const studentController = require('../controllers/studentController');

// Middleware
const { authenticateToken, requireRole } = require('../middleware/auth');

// Auth routes
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.get('/auth/me', authenticateToken, authController.getCurrentUser);

// University & Program routes (public)
router.get('/universities', universityController.getAllUniversities);
router.get('/universities/:id', universityController.getUniversity);
router.get('/universities/:id/programs', universityController.getUniversityPrograms);
router.get('/programs/:id', universityController.getProgram);

// Application routes (student)
router.post('/applications', authenticateToken, applicationController.createApplication);
router.get('/applications/my', authenticateToken, applicationController.getMyApplications);
router.get('/applications/:id', authenticateToken, applicationController.getApplication);
router.put('/applications/:id', authenticateToken, applicationController.updateApplication);
router.post('/applications/:id/submit', authenticateToken, applicationController.submitApplication);

// Application routes (admin)
router.get('/applications', authenticateToken, requireRole('admin', 'super_admin'), applicationController.getAllApplications);
router.get('/admin/applications', authenticateToken, requireRole('admin', 'super_admin'), applicationController.getAllApplications); // Alias for consistency
router.put('/applications/:id/status', authenticateToken, requireRole('admin', 'super_admin'), applicationController.updateApplicationStatus);
router.post('/applications/:id/issues', authenticateToken, requireRole('admin', 'super_admin'), applicationController.raiseIssue);

// Document routes
router.post('/applications/:applicationId/documents', authenticateToken, upload.single('file'), documentController.uploadDocument);
router.get('/applications/:applicationId/documents', authenticateToken, documentController.getApplicationDocuments);
router.get('/documents/:id', authenticateToken, documentController.getDocument);
router.get('/documents/:id/download', authenticateToken, documentController.downloadDocument);
router.post('/documents/:id/confirm', authenticateToken, documentController.confirmExtractedData);
router.put('/documents/:id/status', authenticateToken, requireRole('admin', 'super_admin'), documentController.updateDocumentStatus);

// Payment routes
router.post('/payments/intent', authenticateToken, paymentController.createPaymentIntent);
router.post('/payments/confirm', authenticateToken, paymentController.confirmPayment);
router.get('/payments/history', authenticateToken, paymentController.getPaymentHistory);
router.get('/payments/my', authenticateToken, paymentController.getPaymentHistory); // Alias for consistency

// Admin payment routes
router.get('/admin/payments', authenticateToken, requireRole('admin', 'super_admin'), paymentController.getAllPayments);
router.post('/admin/payments/:id/refund', authenticateToken, requireRole('admin', 'super_admin'), paymentController.processRefund);

// Support ticket routes
router.post('/tickets', authenticateToken, ticketController.createTicket);
router.get('/tickets/my', authenticateToken, ticketController.getMyTickets);
router.get('/tickets', authenticateToken, requireRole('admin', 'super_admin'), ticketController.getAllTickets);
router.get('/tickets/:id', authenticateToken, ticketController.getTicket);
router.post('/tickets/:id/messages', authenticateToken, ticketController.addMessage);
router.put('/tickets/:id/status', authenticateToken, ticketController.updateTicketStatus);

// Admin ticket routes (alias for consistency)
router.get('/admin/tickets', authenticateToken, requireRole('admin', 'super_admin'), ticketController.getAllTickets);
router.patch('/admin/tickets/:id', authenticateToken, requireRole('admin', 'super_admin'), ticketController.updateTicketStatus);

// Admin management routes
router.post('/admin/universities', authenticateToken, requireRole('admin', 'super_admin'), universityController.createUniversity);
router.post('/admin/programs', authenticateToken, requireRole('admin', 'super_admin'), universityController.createProgram);
router.post('/admin/programs/:programId/documents', authenticateToken, requireRole('admin', 'super_admin'), universityController.addRequiredDocument);
router.post('/admin/programs/:programId/eligibility', authenticateToken, requireRole('admin', 'super_admin'), universityController.addEligibilityCriterion);

// Analytics routes (admin)
router.get('/admin/analytics/dashboard', authenticateToken, requireRole('admin', 'super_admin'), analyticsController.getDashboardStats);
router.get('/admin/analytics/trends', authenticateToken, requireRole('admin', 'super_admin'), analyticsController.getApplicationTrends);

// Admin student routes
router.get('/admin/students', authenticateToken, requireRole('admin', 'super_admin'), studentController.getAllStudents);
router.get('/admin/students/:id', authenticateToken, requireRole('admin', 'super_admin'), studentController.getStudent);

module.exports = router;


