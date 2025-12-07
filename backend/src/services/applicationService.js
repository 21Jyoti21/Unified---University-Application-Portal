const pool = require('../db');

class ApplicationService {
  async createApplication(studentId, programId, applicationData) {
    const { personalInfo, academicHistory, additionalInfo } = applicationData;

    const result = await pool.query(
      `INSERT INTO applications (student_id, program_id, personal_info, academic_history, additional_info, status)
       VALUES ($1, $2, $3, $4, $5, 'DRAFT')
       RETURNING *`,
      [
        studentId,
        programId,
        JSON.stringify(personalInfo),
        JSON.stringify(academicHistory),
        JSON.stringify(additionalInfo || {}),
      ]
    );

    return result.rows[0];
  }

  async updateApplication(applicationId, studentId, applicationData) {
    const { personalInfo, academicHistory, additionalInfo, status } = applicationData;

    // Both IDs are UUIDs, not integers
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Invalid application ID');
    }
    if (!studentId || typeof studentId !== 'string') {
      throw new Error('Invalid student ID');
    }

    const result = await pool.query(
      `UPDATE applications 
       SET personal_info = COALESCE($1, personal_info),
           academic_history = COALESCE($2, academic_history),
           additional_info = COALESCE($3, additional_info),
           status = COALESCE($4, status)
       WHERE id = $5 AND student_id = $6
       RETURNING *`,
      [
        personalInfo ? JSON.stringify(personalInfo) : null,
        academicHistory ? JSON.stringify(academicHistory) : null,
        additionalInfo ? JSON.stringify(additionalInfo) : null,
        status || null,
        applicationId,
        studentId,
      ]
    );

    if (result.rows.length === 0) {
      throw new Error('Application not found or unauthorized');
    }

    return result.rows[0];
  }

  async submitApplication(applicationId, studentId) {
    // Both IDs are UUIDs, not integers
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Invalid application ID');
    }
    if (!studentId || typeof studentId !== 'string') {
      throw new Error('Invalid student ID');
    }

    // Check if all required documents are uploaded
    const appResult = await pool.query(
      'SELECT program_id FROM applications WHERE id = $1 AND student_id = $2',
      [applicationId, studentId]
    );

    if (appResult.rows.length === 0) {
      throw new Error('Application not found');
    }

    const programId = appResult.rows[0].program_id;

    // Get required documents
    const requiredDocs = await pool.query(
      'SELECT id, document_type FROM required_documents WHERE program_id = $1 AND is_required = true',
      [programId]
    );

    // Get uploaded documents
    const uploadedDocs = await pool.query(
      'SELECT document_type FROM documents WHERE application_id = $1',
      [applicationId]
    );

    const uploadedTypes = uploadedDocs.rows.map(d => d.document_type);
    const missingDocs = requiredDocs.rows.filter(
      doc => !uploadedTypes.includes(doc.document_type)
    );

    if (missingDocs.length > 0) {
      throw new Error(
        `Missing required documents: ${missingDocs.map(d => d.document_type).join(', ')}`
      );
    }

    // Update status to SUBMITTED and trigger AI verification
    const result = await pool.query(
      `UPDATE applications 
       SET status = 'SUBMITTED', submitted_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND student_id = $2
       RETURNING *`,
      [applicationId, studentId]
    );

    // Log verification
    await pool.query(
      `INSERT INTO verification_logs (application_id, verification_level, action, new_status)
       VALUES ($1::uuid, 'AI', 'APPLICATION_SUBMITTED', 'SUBMITTED')`,
      [applicationId]
    );

    // Trigger Level 1 AI verification process (background job)
    const aiService = require('./aiService');
    setTimeout(async () => {
      try {
        await aiService.verifyApplicationEligibility(applicationId);
      } catch (error) {
        console.error('Background AI verification error:', error);
      }
    }, 2000);

    return result.rows[0];
  }

  async getStudentApplications(studentId) {
    // studentId is a UUID, not an integer
    if (!studentId || typeof studentId !== 'string') {
      throw new Error('Invalid student ID');
    }

    const result = await pool.query(
      `SELECT a.*, 
              p.name as program_name, p.code as program_code,
              u.name as university_name, u.code as university_code
       FROM applications a
       JOIN programs p ON a.program_id = p.id
       JOIN universities u ON p.university_id = u.id
       WHERE a.student_id = $1
       ORDER BY a.created_at DESC`,
      [studentId]
    );

    return result.rows;
  }

  async getApplicationById(applicationId, userId, userRole) {
    // applicationId is a UUID, not an integer
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Invalid application ID');
    }

    let query;
    let params;

    if (userRole === 'student') {
      // userId is also a UUID
      if (!userId || typeof userId !== 'string') {
        throw new Error('Invalid user ID');
      }
      query = `SELECT a.*, 
                      p.name as program_name, p.code as program_code,
                      u.name as university_name, u.code as university_code
               FROM applications a
               JOIN programs p ON a.program_id = p.id
               JOIN universities u ON p.university_id = u.id
               WHERE a.id = $1 AND a.student_id = $2`;
      params = [applicationId, userId];
    } else {
      // Admin or super_admin - no need to validate userId
      query = `SELECT a.*, 
                      p.name as program_name, p.code as program_code,
                      u.name as university_name, u.code as university_code,
                      us.email as student_email, us.first_name as student_first_name,
                      us.last_name as student_last_name
               FROM applications a
               JOIN programs p ON a.program_id = p.id
               JOIN universities u ON p.university_id = u.id
               JOIN users us ON a.student_id = us.id
               WHERE a.id = $1`;
      params = [applicationId];
    }

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      throw new Error('Application not found');
    }

    return result.rows[0];
  }

  async getAllApplications(filters = {}) {
    let query = `SELECT a.*, 
                        a.student_id,
                        p.name as program_name, p.code as program_code,
                        u.name as university_name, u.code as university_code,
                        us.email as student_email, 
                        us.first_name as student_first_name,
                        us.last_name as student_last_name,
                        us.first_name || ' ' || us.last_name as student_name
                 FROM applications a
                 JOIN programs p ON a.program_id = p.id
                 JOIN universities u ON p.university_id = u.id
                 JOIN users us ON a.student_id = us.id
                 WHERE 1=1`;
    
    const params = [];
    let paramIndex = 1;

    if (filters.status) {
      query += ` AND a.status = $${paramIndex}`;
      params.push(String(filters.status));
      paramIndex++;
    }

    if (filters.programId) {
      // programId is a UUID, not an integer
      if (typeof filters.programId === 'string') {
        query += ` AND a.program_id = $${paramIndex}`;
        params.push(filters.programId);
        paramIndex++;
      }
    }

    if (filters.universityId) {
      // universityId is a UUID, not an integer
      if (typeof filters.universityId === 'string') {
        query += ` AND p.university_id = $${paramIndex}`;
        params.push(filters.universityId);
        paramIndex++;
      }
    }

    query += ' ORDER BY a.created_at DESC';

    const result = await pool.query(query, params);
    return result.rows;
  }

  async updateApplicationStatus(applicationId, adminId, newStatus, notes = null) {
    // Both IDs are UUIDs, not integers
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Invalid application ID');
    }
    if (!adminId || typeof adminId !== 'string') {
      throw new Error('Invalid admin ID');
    }

    // Get current status
    const currentResult = await pool.query(
      'SELECT status FROM applications WHERE id = $1',
      [applicationId]
    );

    if (currentResult.rows.length === 0) {
      throw new Error('Application not found');
    }

    const previousStatus = currentResult.rows[0].status;

    // Ensure notes is explicitly null if empty/undefined, and ensure status is a string
    const notesValue = (notes && typeof notes === 'string' && notes.trim()) ? notes.trim() : null;
    const statusValue = String(newStatus);

    // Update status
    const result = await pool.query(
      `UPDATE applications 
       SET status = $1::text, admin_notes = COALESCE($2::text, admin_notes),
           verified_at = CASE WHEN $1::text = 'VERIFIED' THEN CURRENT_TIMESTAMP ELSE verified_at END
       WHERE id = $3::uuid
       RETURNING *`,
      [statusValue, notesValue, applicationId]
    );

    // Log verification
    await pool.query(
      `INSERT INTO verification_logs (application_id, verified_by, verification_level, 
                                      action, notes, previous_status, new_status)
       VALUES ($1::uuid, $2::uuid, 'MANUAL', 'STATUS_UPDATE', $3::text, $4::text, $5::text)`,
      [applicationId, adminId, notesValue, String(previousStatus), statusValue]
    );

    return result.rows[0];
  }

  async raiseIssue(applicationId, documentId, adminId, issueData) {
    const { issueType, title, description } = issueData;

    // All IDs are UUIDs, not integers
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Invalid application ID');
    }
    if (!adminId || typeof adminId !== 'string') {
      throw new Error('Invalid admin ID');
    }
    const docId = documentId && typeof documentId === 'string' ? documentId : null;

    // Create issue
    const issueResult = await pool.query(
      `INSERT INTO issues (application_id, document_id, raised_by, issue_type, title, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [applicationId, docId, adminId, issueType, title, description]
    );

    // Update application status
    await this.updateApplicationStatus(applicationId, adminId, 'ISSUE_RAISED', description);

    return issueResult.rows[0];
  }
}

module.exports = new ApplicationService();


