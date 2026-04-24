require('dotenv').config();
const db = require('./src/config/database');

async function checkSchema() {
  const merchantDb = db.getDb('merchant');
  try {
    console.log('Checking "products" table schema...');
    const res = await merchantDb.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'products'
    `);
    
    if (res.rows.length === 0) {
      console.log('Table "products" does not exist!');
    } else {
      console.log('Columns in "products" table:');
      res.rows.forEach(row => {
        console.log(`- ${row.column_name} (${row.data_type})`);
      });
    }

    console.log('\nChecking "listings" table schema...');
    const res2 = await merchantDb.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'listings'
    `);
    console.log('Columns in "listings" table:');
    res2.rows.forEach(row => {
      console.log(`- ${row.column_name} (${row.data_type})`);
    });

  } catch (err) {
    console.error('Error checking schema:', err.message);
  } finally {
    process.exit();
  }
}

checkSchema();
