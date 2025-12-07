const pool = require('../db');

class StudentController {
  async getAllStudents(req, res, next) {
    try {
      const filters = {
        search: req.query.search,
      };

      let query = `SELECT 
                      u.id,
                      u.email,
                      u.first_name,
                      u.last_name,
                      u.phone,
                      u.is_active,
                      u.email_verified,
                      u.created_at,
                      COUNT(DISTINCT a.id) as application_count
                   FROM users u
                   LEFT JOIN applications a ON u.id = a.student_id
                   WHERE u.role = 'student'`;

      const params = [];
      let paramIndex = 1;

      if (filters.search) {
        query += ` AND (
          u.first_name ILIKE $${paramIndex} OR 
          u.last_name ILIKE $${paramIndex} OR 
          u.email ILIKE $${paramIndex}
        )`;
        params.push(`%${filters.search}%`);
        paramIndex++;
      }

      query += ` GROUP BY u.id, u.email, u.first_name, u.last_name, u.phone, u.is_active, u.email_verified, u.created_at
                 ORDER BY u.created_at DESC`;

      const result = await pool.query(query, params);
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }

  async getStudent(req, res, next) {
    try {
      const { id } = req.params;

      // Get student info
      const studentResult = await pool.query(
        `SELECT id, email, first_name, last_name, phone, is_active, email_verified, created_at
         FROM users
         WHERE id = $1 AND role = 'student'`,
        [id]
      );

      if (studentResult.rows.length === 0) {
        return res.status(404).json({ error: 'Student not found' });
      }

      const student = studentResult.rows[0];

      // Get student's applications
      const applicationsResult = await pool.query(
        `SELECT a.*, 
                p.name as program_name,
                p.code as program_code,
                u.name as university_name,
                u.code as university_code
         FROM applications a
         JOIN programs p ON a.program_id = p.id
         JOIN universities u ON p.university_id = u.id
         WHERE a.student_id = $1
         ORDER BY a.created_at DESC`,
        [id]
      );

      student.applications = applicationsResult.rows;

      res.json(student);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new StudentController();
