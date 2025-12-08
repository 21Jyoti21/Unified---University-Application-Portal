require('dotenv').config();
const pool = require('./src/db/index');

async function checkUniversities() {
  try {
    console.log('Checking universities in database...\n');
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const allResult = await pool.query('SELECT COUNT(*) as count FROM universities');
    console.log(`Total universities in database: ${allResult.rows[0].count}`);
    
    const activeResult = await pool.query('SELECT COUNT(*) as count FROM universities WHERE is_active = true');
    console.log(`Active universities: ${activeResult.rows[0].count}`);
    
    const listResult = await pool.query('SELECT name, code, is_active FROM universities ORDER BY name');
    console.log('\nUniversities list:');
    listResult.rows.forEach((uni, idx) => {
      const status = uni.is_active ? 'Y' : 'N';
      console.log(`   ${idx + 1}. ${status} ${uni.name} (${uni.code})`);
    });
    
    const progResult = await pool.query('SELECT COUNT(*) as count FROM programs WHERE is_active = true');
    console.log(`\nActive programs: ${progResult.rows[0].count}`);
    
    await pool.end();
    console.log('\nCheck completed!');
  } catch (error) {
    console.error('Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

checkUniversities();
