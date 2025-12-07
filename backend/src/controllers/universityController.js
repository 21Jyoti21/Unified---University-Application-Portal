const pool = require('../db');

class UniversityController {
  async getAllUniversities(req, res, next) {
    try {
      const result = await pool.query(
        'SELECT * FROM universities WHERE is_active = true ORDER BY name'
      );
      res.json(result.rows);
    } catch (error) {
      next(error);
    }
  }

  async getUniversity(req, res, next) {
    try {
      const { id } = req.params;
      
      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(id)) {
        return res.status(400).json({ error: 'Invalid university ID format' });
      }

      const result = await pool.query('SELECT * FROM universities WHERE id = $1::uuid', [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'University not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      next(error);
    }
  }

  async getUniversityPrograms(req, res, next) {
    try {
      const { id } = req.params;
      
      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(id)) {
        return res.status(400).json({ error: 'Invalid university ID format' });
      }

      const result = await pool.query(
        `SELECT p.*, u.name as university_name, u.code as university_code
         FROM programs p
         JOIN universities u ON p.university_id = u.id
         WHERE p.university_id = $1::uuid AND p.is_active = true
         ORDER BY p.name`,
        [id]
      );

      // Get eligibility criteria for each program
      const programs = await Promise.all(
        result.rows.map(async (program) => {
          const criteriaResult = await pool.query(
            'SELECT * FROM eligibility_criteria WHERE program_id = $1::uuid ORDER BY field_name',
            [program.id]
          );
          program.eligibilityCriteria = criteriaResult.rows;
          return program;
        })
      );

      res.json(programs);
    } catch (error) {
      next(error);
    }
  }

  async getProgram(req, res, next) {
    try {
      const { id } = req.params;
      
      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(id)) {
        return res.status(400).json({ error: 'Invalid program ID format' });
      }

      const result = await pool.query(
        `SELECT p.*, u.name as university_name, u.code as university_code
         FROM programs p
         JOIN universities u ON p.university_id = u.id
         WHERE p.id = $1::uuid`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Program not found' });
      }

      const program = result.rows[0];

      // Get required documents
      const docsResult = await pool.query(
        'SELECT * FROM required_documents WHERE program_id = $1::uuid ORDER BY order_index',
        [id]
      );
      program.requiredDocuments = docsResult.rows;

      // Get eligibility criteria
      const criteriaResult = await pool.query(
        'SELECT * FROM eligibility_criteria WHERE program_id = $1::uuid ORDER BY field_name',
        [id]
      );
      program.eligibilityCriteria = criteriaResult.rows;

      res.json(program);
    } catch (error) {
      next(error);
    }
  }

  async createUniversity(req, res, next) {
    try {
      const { name, code, description, location, website } = req.body;

      if (!name || !code) {
        return res.status(400).json({ error: 'Name and code are required' });
      }

      const result = await pool.query(
        `INSERT INTO universities (name, code, description, location, website)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [name, code, description, location, website]
      );

      res.status(201).json({
        message: 'University created successfully',
        university: result.rows[0],
      });
    } catch (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'University with this code already exists' });
      }
      next(error);
    }
  }

  async createProgram(req, res, next) {
    try {
      const { universityId, name, code, degreeType, description, durationYears, intakeSeason } = req.body;

      if (!universityId || !name || !code || !degreeType) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(universityId)) {
        return res.status(400).json({ error: 'Invalid university ID format' });
      }

      // Ensure all values are properly typed
      const durationYearsInt = durationYears ? parseInt(durationYears, 10) : null;
      const result = await pool.query(
        `INSERT INTO programs (university_id, name, code, degree_type, description, duration_years, intake_season)
         VALUES ($1::uuid, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          universityId, 
          String(name), 
          String(code), 
          String(degreeType), 
          description ? String(description) : null, 
          durationYearsInt, 
          intakeSeason ? String(intakeSeason) : null
        ]
      );

      res.status(201).json({
        message: 'Program created successfully',
        program: result.rows[0],
      });
    } catch (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Program with this code already exists for this university' });
      }
      next(error);
    }
  }

  async addRequiredDocument(req, res, next) {
    try {
      const { programId } = req.params;
      const { documentType, documentName, isRequired, description, orderIndex } = req.body;

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(programId)) {
        return res.status(400).json({ error: 'Invalid program ID format' });
      }

      if (!documentType || !documentName) {
        return res.status(400).json({ error: 'Document type and name are required' });
      }

      // Ensure all values are properly typed
      const orderIndexInt = orderIndex ? parseInt(orderIndex, 10) : 0;
      const result = await pool.query(
        `INSERT INTO required_documents (program_id, document_type, document_name, is_required, description, order_index)
         VALUES ($1::uuid, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          programId, 
          String(documentType), 
          String(documentName), 
          isRequired !== false, 
          description ? String(description) : null, 
          orderIndexInt
        ]
      );

      res.status(201).json({
        message: 'Required document added successfully',
        document: result.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }

  async addEligibilityCriterion(req, res, next) {
    try {
      const { programId } = req.params;
      const { criterionType, fieldName, operator, thresholdValue, isRequired } = req.body;

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(programId)) {
        return res.status(400).json({ error: 'Invalid program ID format' });
      }

      if (!criterionType || !fieldName || !operator || thresholdValue === undefined) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Ensure all values are properly typed
      const thresholdValueNum = parseFloat(thresholdValue);
      if (isNaN(thresholdValueNum)) {
        return res.status(400).json({ error: 'Invalid threshold value' });
      }
      
      const result = await pool.query(
        `INSERT INTO eligibility_criteria (program_id, criterion_type, field_name, operator, threshold_value, is_required)
         VALUES ($1::uuid, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          programId, 
          String(criterionType), 
          String(fieldName), 
          String(operator), 
          thresholdValueNum, 
          isRequired !== false
        ]
      );

      res.status(201).json({
        message: 'Eligibility criterion added successfully',
        criterion: result.rows[0],
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new UniversityController();


