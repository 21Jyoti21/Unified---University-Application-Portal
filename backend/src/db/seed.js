const pool = require('./index');

async function seedData() {
  try {
    console.log('🌱 Starting seed process...');
    
    // Wait a moment for database connection to establish
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Test connection first
    try {
      await pool.query('SELECT 1');
      console.log('✅ Database connection verified');
    } catch (err) {
      console.error('❌ Database connection failed:', err.message);
      throw err;
    }
    
    console.log('📚 Seeding IITs and programs...');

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
      // Get or create university, ensure is_active is true
      let uniResult = await pool.query(`
        SELECT id, is_active FROM universities WHERE code = $1
      `, [iit.code]);

      let universityId;
      if (uniResult.rows.length === 0) {
        // Create new university
        uniResult = await pool.query(`
          INSERT INTO universities (name, code, description, location, is_active)
          VALUES ($1, $2, 'Premier engineering institution', $3, true)
          RETURNING id
        `, [iit.name, iit.code, iit.location]);
        universityId = uniResult.rows[0].id;
        console.log(`✅ Added ${iit.name} (${iit.code})`);
      } else {
        // University exists - ensure it's active
        universityId = uniResult.rows[0].id;
        if (!uniResult.rows[0].is_active) {
          await pool.query(`
            UPDATE universities SET is_active = true WHERE id = $1
          `, [universityId]);
          console.log(`✅ Activated ${iit.name} (${iit.code})`);
        } else {
          console.log(`ℹ️  ${iit.name} (${iit.code}) already exists and is active`);
        }
      }
      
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
          // Get or create program
          let progResult = await pool.query(`
            SELECT id FROM programs 
            WHERE university_id = $1 AND code = $2
          `, [universityId, program.code]);

          let programId;
          if (progResult.rows.length === 0) {
            // Create new program
            progResult = await pool.query(`
              INSERT INTO programs (university_id, name, code, degree_type, description, duration_years, intake_season)
              VALUES ($1, $2, $3, $4, $5, $6, $7)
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
            programId = progResult.rows[0].id;
            console.log(`  - Added program: ${program.name}`);
          } else {
            programId = progResult.rows[0].id;
          }

          // Add required documents for programs
          if (programId) {
            
            let requiredDocs = [];
            
            if (program.degreeType === 'M.Tech') {
              // M.Tech required documents (as per user story)
              requiredDocs = [
                { type: 'AADHAR_CARD', name: 'Aadhar Card', required: true, description: 'Identity verification document', order: 1 },
                { type: 'DRIVER_LICENSE', name: 'Driver License', required: false, description: 'Optional secondary ID', order: 2 },
                { type: 'TENTH_MARKSHEET', name: '10th Marksheet', required: true, description: 'Secondary education qualification', order: 3 },
                { type: 'TWELFTH_MARKSHEET', name: '12th Marksheet', required: true, description: 'Higher secondary qualification', order: 4 },
              ];
            } else if (program.degreeType === 'B.Tech') {
              // B.Tech required documents
              requiredDocs = [
                { type: 'AADHAR_CARD', name: 'Aadhar Card', required: true, description: 'Identity verification document', order: 1 },
                { type: 'DRIVER_LICENSE', name: 'Driver License', required: false, description: 'Optional secondary ID', order: 2 },
                { type: 'TENTH_MARKSHEET', name: '10th Marksheet', required: true, description: 'Secondary education qualification', order: 3 },
                { type: 'TWELFTH_MARKSHEET', name: '12th Marksheet', required: true, description: 'Higher secondary qualification', order: 4 },
              ];
            }

            let docsAdded = 0;
            for (const doc of requiredDocs) {
              const docResult = await pool.query(`
                INSERT INTO required_documents (program_id, document_type, document_name, is_required, description, order_index)
                SELECT $1::uuid, $2::varchar, $3::varchar, $4::boolean, $5::text, $6::integer
                WHERE NOT EXISTS (
                  SELECT 1 FROM required_documents 
                  WHERE program_id = $1 AND document_type = $2
                )
                RETURNING id
              `, [programId, doc.type, doc.name, doc.required, doc.description || null, doc.order]);
              
              if (docResult.rows.length > 0) {
                docsAdded++;
              }
            }
            if (docsAdded > 0) {
              console.log(`    - Added ${docsAdded} required document(s) for ${program.name}`);
            }
          }
        }
      }
    
    // Verify the seeding
    const countResult = await pool.query(`
      SELECT COUNT(*) as count FROM universities WHERE is_active = true
    `);
    const programCountResult = await pool.query(`
      SELECT COUNT(*) as count FROM programs WHERE is_active = true
    `);
    
    console.log('\n📊 Seeding Summary:');
    console.log(`   Universities: ${countResult.rows[0].count}`);
    console.log(`   Programs: ${programCountResult.rows[0].count}`);
    console.log('\n✅ Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
}

seedData();

