const pool = require('../db');
const path = require('path');
const fs = require('fs').promises;

class DocumentService {
  async uploadDocument(applicationId, documentData, file) {
    const { documentType, uploadOrder } = documentData;

    // applicationId is a UUID, not an integer
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Invalid application ID');
    }

    // Create uploads directory if it doesn't exist
    const uploadDir = path.join(__dirname, '../../uploads', applicationId);
    await fs.mkdir(uploadDir, { recursive: true });

    // Generate unique filename
    const fileExt = path.extname(file.originalname);
    const fileName = `${documentType}_${Date.now()}${fileExt}`;
    const filePath = path.join(uploadDir, fileName);

    // Save file
    await fs.writeFile(filePath, file.buffer);

    // Insert document record
    const result = await pool.query(
      `INSERT INTO documents (application_id, document_type, file_name, file_path, 
                             file_size, mime_type, upload_order, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'UPLOADED')
       RETURNING *`,
      [
        applicationId,
        documentType,
        file.originalname,
        filePath,
        file.size,
        file.mimetype,
        uploadOrder || 0,
      ]
    );

    // TODO: Trigger AI extraction process (background job)

    return result.rows[0];
  }

  async getApplicationDocuments(applicationId) {
    // applicationId is a UUID, not an integer
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Invalid application ID');
    }

    const result = await pool.query(
      'SELECT * FROM documents WHERE application_id = $1 ORDER BY upload_order, created_at',
      [applicationId]
    );

    return result.rows;
  }

  async updateDocumentStatus(documentId, status, adminNotes = null) {
    // documentId is a UUID, not an integer
    if (!documentId || typeof documentId !== 'string') {
      throw new Error('Invalid document ID');
    }

    const result = await pool.query(
      `UPDATE documents 
       SET status = $1, admin_notes = COALESCE($2, admin_notes)
       WHERE id = $3
       RETURNING *`,
      [status, adminNotes || null, documentId]
    );

    if (result.rows.length === 0) {
      throw new Error('Document not found');
    }

    return result.rows[0];
  }

  async updateExtractedData(documentId, extractedData, confidenceScore) {
    // documentId is a UUID, not an integer
    if (!documentId || typeof documentId !== 'string') {
      throw new Error('Invalid document ID');
    }

    const result = await pool.query(
      `UPDATE documents 
       SET extracted_data = $1, ai_confidence_score = $2, status = 'EXTRACTED'
       WHERE id = $3
       RETURNING *`,
      [JSON.stringify(extractedData), confidenceScore, documentId]
    );

    if (result.rows.length === 0) {
      throw new Error('Document not found');
    }

    return result.rows[0];
  }

  async confirmExtractedData(documentId, studentId) {
    // Both IDs are UUIDs, not integers
    if (!documentId || typeof documentId !== 'string') {
      throw new Error('Invalid document ID');
    }
    if (!studentId || typeof studentId !== 'string') {
      throw new Error('Invalid student ID');
    }

    // Verify document belongs to student's application
    const docResult = await pool.query(
      `SELECT d.* FROM documents d
       JOIN applications a ON d.application_id = a.id
       WHERE d.id = $1 AND a.student_id = $2`,
      [documentId, studentId]
    );

    if (docResult.rows.length === 0) {
      throw new Error('Document not found or unauthorized');
    }

    const result = await pool.query(
      `UPDATE documents 
       SET status = 'STUDENT_CONFIRMED'
       WHERE id = $1
       RETURNING *`,
      [documentId]
    );

    return result.rows[0];
  }

  async getDocumentFile(documentId, userId, userRole) {
    // Both IDs are UUIDs, not integers
    if (!documentId || typeof documentId !== 'string') {
      throw new Error('Invalid document ID');
    }
    if (!userId || typeof userId !== 'string') {
      throw new Error('Invalid user ID');
    }

    let query;
    let params;

    if (userRole === 'student') {
      query = `SELECT d.* FROM documents d
               JOIN applications a ON d.application_id = a.id
               WHERE d.id = $1 AND a.student_id = $2`;
      params = [documentId, userId];
    } else {
      query = 'SELECT * FROM documents WHERE id = $1';
      params = [documentId];
    }

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      throw new Error('Document not found or unauthorized');
    }

    return result.rows[0];
  }
}

module.exports = new DocumentService();


