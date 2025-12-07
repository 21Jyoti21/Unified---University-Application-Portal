/**
 * Quick connection test for Neon database
 */

require('dotenv').config();
const { Pool } = require('pg');

async function test() {
  console.log('Testing Neon connection...\n');
  
  if (!process.env.DATABASE_URL) {
    console.error('❌ DATABASE_URL not found in .env');
    process.exit(1);
  }
  
  console.log('✅ DATABASE_URL found');
  const connStr = process.env.DATABASE_URL.trim();
  console.log('Connection string length:', connStr.length);
  console.log('Starts with postgresql://', connStr.startsWith('postgresql://'));
  console.log('Contains neon.tech:', connStr.includes('neon.tech'));
  console.log('Contains sslmode:', connStr.includes('sslmode'));
  
  const pool = new Pool({
    connectionString: connStr,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });
  
  try {
    console.log('\n🔄 Attempting connection...');
    const result = await pool.query('SELECT NOW(), version()');
    console.log('✅ SUCCESS! Connected to Neon');
    console.log('Time:', result.rows[0].now);
    console.log('Version:', result.rows[0].version.split(' ')[0]);
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('\n❌ Connection failed!');
    console.error('Error:', err.message);
    console.error('Code:', err.code);
    console.error('\nFull error:', err);
    await pool.end();
    process.exit(1);
  }
}

test();


