require('dotenv').config();
const { Pool } = require('pg');

async function verifyNeonConnection() {
  console.log('Verifying Neon Database Connection...\n');

  if (!process.env.DATABASE_URL) {
    console.error('ERROR: DATABASE_URL is not set in your .env file!');
    console.log('\nPlease add this line to your backend/.env file:');
    console.log('DATABASE_URL=postgresql://neondb_owner:npg_qEpe4siaKy9R@ep-crimson-unit-a4nhkd1x-pooler.us-east-1.aws.neon.tech/uap_db?sslmode=require&channel_binding=require\n');
    process.exit(1);
  }

  console.log('DATABASE_URL is set');
  console.log('Connection string:', process.env.DATABASE_URL.replace(/:[^:@]+@/, ':****@'));

  const connectionString = process.env.DATABASE_URL.trim();
  const poolConfig = {
    connectionString: connectionString,
    ssl: { rejectUnauthorized: false },
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
    allowExitOnIdle: true,
  };

  const pool = new Pool(poolConfig);

  try {
    console.log('\nTesting database connection...');
    const result = await pool.query('SELECT NOW() as current_time, version() as pg_version');
    
    console.log('Database connected successfully!');
    console.log('Server time:', result.rows[0].current_time);
    console.log('PostgreSQL version:', result.rows[0].pg_version.split(' ')[0] + ' ' + result.rows[0].pg_version.split(' ')[1]);

    console.log('\nChecking database tables...');
    const tablesResult = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);

    if (tablesResult.rows.length === 0) {
      console.log('No tables found. You need to run migrations.');
      console.log('   Run: npm run migrate');
    } else {
      console.log(`Found ${tablesResult.rows.length} tables:`);
      tablesResult.rows.forEach(row => {
        console.log(`   - ${row.table_name}`);
      });
    }

    console.log('\nChecking default users...');
    try {
      const usersResult = await pool.query(`
        SELECT email, role, first_name, last_name 
        FROM users 
        ORDER BY role, email
      `);
      
      if (usersResult.rows.length === 0) {
        console.log('No users found. Run migrations to create default users.');
      } else {
        console.log(`Found ${usersResult.rows.length} users:`);
        usersResult.rows.forEach(user => {
          console.log(`   - ${user.email} (${user.role}) - ${user.first_name} ${user.last_name}`);
        });
      }
    } catch (err) {
      if (err.message.includes('does not exist')) {
        console.log('Users table does not exist. Run migrations first.');
      } else {
        throw err;
      }
    }

    console.log('\nAll checks passed! Your Neon database is ready to use.');
    console.log('\nNext steps:');
    console.log('   1. If tables are missing, run: npm run migrate');
    console.log('   2. Start your server: npm run dev');

  } catch (error) {
    console.error('\nDatabase connection failed!');
    console.error('Error:', error.message);
    
    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNREFUSED') {
      console.log('\nTroubleshooting tips:');
      console.log('   - Check your internet connection');
      console.log('   - Verify the DATABASE_URL is correct');
      console.log('   - Ensure your Neon database is active');
    }
    
    process.exit(1);
  } finally {
    await pool.end();
  }
}

verifyNeonConnection();

