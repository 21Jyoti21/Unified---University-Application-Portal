const { Pool } = require('pg');
require('dotenv').config();

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL is not set in your .env file!');
  console.error('Please add: DATABASE_URL=postgresql://neondb_owner:npg_qEpe4siaKy9R@ep-crimson-unit-a4nhkd1x-pooler.us-east-1.aws.neon.tech/uap_db?sslmode=require&channel_binding=require');
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL.trim();

const poolConfig = {
  connectionString: connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
  allowExitOnIdle: true,
};

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected error on idle client:', err.message);
  console.error('Error code:', err.code);
});

// Test connection with better error handling
async function testConnection() {
  try {
    const client = await pool.connect();
    
    const dbName = await client.query("SELECT current_database()");
    console.log("Connected to database:", dbName.rows[0].current_database);
    
    const result = await client.query('SELECT NOW() as current_time, version() as pg_version');
    console.log('Database connected successfully at', result.rows[0].current_time);
    console.log('PostgreSQL:', result.rows[0].pg_version.split(' ')[0] + ' ' + result.rows[0].pg_version.split(' ')[1]);
    client.release();
  } catch (err) {
    console.error('Database connection failed!');
    console.error('Error message:', err.message);
    console.error('Error code:', err.code);
    if (err.code === 'ETIMEDOUT' || err.code === 'ECONNREFUSED') {
      console.error('Troubleshooting:');
      console.error('   - Check your internet connection');
      console.error('   - Verify DATABASE_URL in .env file');
      console.error('   - Ensure Neon database is active');
      console.error('   - Check if connection string has correct format');
    }
    if (err.message.includes('password authentication failed')) {
      console.error('Password authentication failed - check your connection string credentials');
    }
    if (err.message.includes('does not exist')) {
      console.error('Database does not exist - verify database name in connection string');
    }
  }
}

testConnection();

module.exports = pool;


