require('dotenv').config();
const db = require('./src/config/database');

async function checkUsers() {
  const merchantDb = db.getDb('merchant');
  try {
    const result = await merchantDb.query('SELECT id, name, role, mobile FROM users LIMIT 10');
    console.log('Users found:', result.rows);
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await db.closeAll();
  }
}

checkUsers();
