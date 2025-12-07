const fs = require('fs');
const path = require('path');
const pool = require('./index');

async function runMigrations() {
  try {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('Running database migrations...');
    await pool.query(schema);
    console.log('Database migrations completed successfully!');
    
    // Insert default admin user (password: admin123 - change in production!)
    const bcrypt = require('bcryptjs');
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    
    await pool.query(`
      INSERT INTO users (email, password_hash, role, first_name, last_name, is_active, email_verified)
      VALUES ('admin@uap.com', $1, 'admin', 'Admin', 'User', true, true)
      ON CONFLICT (email) DO NOTHING
    `, [adminPasswordHash]);
    
    // Insert default student user (password: 909090)
    const studentPasswordHash = await bcrypt.hash('909090', 10);
    
    await pool.query(`
      INSERT INTO users (email, password_hash, role, first_name, last_name, is_active, email_verified)
      VALUES ('22ucs096@lnmiit.ac.in', $1, 'student', 'Student', 'User', true, true)
      ON CONFLICT (email) DO NOTHING
    `, [studentPasswordHash]);
    
    // Insert all IITs (23 total)
    const iits = [
      // Original 7 IITs
      { name: 'Indian Institute of Technology Bombay', code: 'IITB', location: 'Mumbai, Maharashtra' },
      { name: 'Indian Institute of Technology Delhi', code: 'IITD', location: 'New Delhi' },
      { name: 'Indian Institute of Technology Madras', code: 'IITM', location: 'Chennai, Tamil Nadu' },
      { name: 'Indian Institute of Technology Kanpur', code: 'IITK', location: 'Kanpur, Uttar Pradesh' },
      { name: 'Indian Institute of Technology Kharagpur', code: 'IITKGP', location: 'Kharagpur, West Bengal' },
      { name: 'Indian Institute of Technology Roorkee', code: 'IITR', location: 'Roorkee, Uttarakhand' },
      { name: 'Indian Institute of Technology Guwahati', code: 'IITG', location: 'Guwahati, Assam' },
      // Newer IITs
      { name: 'Indian Institute of Technology Hyderabad', code: 'IITH', location: 'Hyderabad, Telangana' },
      { name: 'Indian Institute of Technology Gandhinagar', code: 'IITGN', location: 'Gandhinagar, Gujarat' },
      { name: 'Indian Institute of Technology Ropar', code: 'IITRPR', location: 'Rupnagar, Punjab' },
      { name: 'Indian Institute of Technology Patna', code: 'IITP', location: 'Patna, Bihar' },
      { name: 'Indian Institute of Technology Bhubaneswar', code: 'IITBBS', location: 'Bhubaneswar, Odisha' },
      { name: 'Indian Institute of Technology Varanasi', code: 'IITBHU', location: 'Varanasi, Uttar Pradesh' },
      { name: 'Indian Institute of Technology Vadodara', code: 'IITV', location: 'Vadodara, Gujarat' },
      { name: 'Indian Institute of Technology Dhanbad', code: 'IITISM', location: 'Dhanbad, Jharkhand' },
      { name: 'Indian Institute of Technology Dharwad', code: 'IITDH', location: 'Dharwad, Karnataka' },
      { name: 'Indian Institute of Technology Goa', code: 'IITGOA', location: 'Goa' },
      { name: 'Indian Institute of Technology Jammu', code: 'IITJMU', location: 'Jammu, Jammu and Kashmir' },
      { name: 'Indian Institute of Technology Mandi', code: 'IITMANDI', location: 'Mandi, Himachal Pradesh' },
      { name: 'Indian Institute of Technology Palakkad', code: 'IITPKD', location: 'Palakkad, Kerala' },
      { name: 'Indian Institute of Technology Tirupati', code: 'IITT', location: 'Tirupati, Andhra Pradesh' },
      { name: 'Indian Institute of Technology Bhilai', code: 'IITBHI', location: 'Bhilai, Chhattisgarh' },
      { name: 'Indian Institute of Technology Jodhpur', code: 'IITJ', location: 'Jodhpur, Rajasthan' },
      { name: 'Indian Institute of Technology Indore', code: 'IITI', location: 'Indore, Madhya Pradesh' },
    ];

    for (const iit of iits) {
      const uniResult = await pool.query(`
        INSERT INTO universities (name, code, description, location)
        VALUES ($1, $2, 'Premier engineering institution', $3)
        ON CONFLICT (code) DO NOTHING
        RETURNING id
      `, [iit.name, iit.code, iit.location]);

      if (uniResult.rows.length > 0) {
        const universityId = uniResult.rows[0].id;
        
        // Add sample programs for each IIT
        const programs = [
          {
            name: 'Master of Technology in Computer Science and Engineering',
            code: 'MTECH_CSE',
            degreeType: 'M.Tech',
            description: 'Advanced program in Computer Science and Engineering',
            durationYears: 2,
            intakeSeason: 'Autumn'
          },
          {
            name: 'Master of Technology in Electrical Engineering',
            code: 'MTECH_EE',
            degreeType: 'M.Tech',
            description: 'Advanced program in Electrical Engineering',
            durationYears: 2,
            intakeSeason: 'Autumn'
          },
          {
            name: 'Master of Technology in Mechanical Engineering',
            code: 'MTECH_ME',
            degreeType: 'M.Tech',
            description: 'Advanced program in Mechanical Engineering',
            durationYears: 2,
            intakeSeason: 'Autumn'
          },
          {
            name: 'Bachelor of Technology in Computer Science',
            code: 'BTECH_CSE',
            degreeType: 'B.Tech',
            description: 'Undergraduate program in Computer Science',
            durationYears: 4,
            intakeSeason: 'Autumn'
          },
        ];

        for (const program of programs) {
          const progResult = await pool.query(`
            INSERT INTO programs (university_id, name, code, degree_type, description, duration_years, intake_season)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (university_id, code) DO NOTHING
            RETURNING id
          `, [
            universityId,
            program.name,
            program.code,
            program.degreeType,
            program.description,
            program.durationYears,
            program.intakeSeason
          ]);

          // Add required documents for M.Tech programs (as per user story)
          if (program.degreeType === 'M.Tech' && progResult.rows.length > 0) {
            const programId = progResult.rows[0].id;
            
            const requiredDocs = [
              { type: 'AADHAR_CARD', name: 'Aadhar Card', required: true, description: 'Identity verification document', order: 1 },
              { type: 'DRIVER_LICENSE', name: 'Driver License', required: false, description: 'Optional secondary ID', order: 2 },
              { type: 'TENTH_MARKSHEET', name: '10th Marksheet', required: true, description: 'Secondary education qualification', order: 3 },
              { type: 'TWELFTH_MARKSHEET', name: '12th Marksheet', required: true, description: 'Higher secondary qualification', order: 4 },
            ];

            for (const doc of requiredDocs) {
              await pool.query(`
                INSERT INTO required_documents (program_id, document_type, document_name, is_required, description, order_index)
                VALUES ($1, $2, $3, $4, $5, $6)
                ON CONFLICT DO NOTHING
              `, [programId, doc.type, doc.name, doc.required, doc.description, doc.order]);
            }
          }
        }
      }
    }
    
    console.log('Default data seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

runMigrations();


