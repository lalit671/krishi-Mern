const { Pool } = require('pg');

// Create connection pools for both databases
const pools = {
  farmer: new Pool({
    connectionString: process.env.FARMER_DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 30,
    idleTimeoutMillis: 60000,
    connectionTimeoutMillis: 30000,
    // Force IPv4 to bypass network timeout issues
    options: '-c client_encoding=utf8',
    family: 4 
  }),
  merchant: new Pool({
    connectionString: process.env.MERCHANT_DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 30,
    idleTimeoutMillis: 60000,
    connectionTimeoutMillis: 30000,
    family: 4
  })
};

// Log connection status
pools.farmer.on('connect', () => {
  console.log('[DB] Farmer database connected');
});

pools.merchant.on('connect', () => {
  console.log('[DB] Merchant database connected');
});

pools.farmer.on('error', (err) => {
  console.error('[DB] Farmer database error:', err.message);
});

pools.merchant.on('error', (err) => {
  console.error('[DB] Merchant database error:', err.message);
});

/**
 * Get database pool based on user role
 * @param {string} role - 'farmer', 'merchant', or 'admin'
 * @returns {Pool} PostgreSQL connection pool
 */
function getDb(role) {
  if (role === 'merchant') {
    return pools.merchant;
  }
  // Default to farmer database for farmers and admins
  return pools.farmer;
}

/**
 * Execute query on farmer database (default)
 * @param {string} text - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise} Query result
 */
async function query(text, params) {
  return pools.farmer.query(text, params);
}

/**
 * Close all database connections
 */
async function closeAll() {
  await pools.farmer.end();
  await pools.merchant.end();
  console.log('[DB] All database connections closed');
}

module.exports = {
  getDb,
  query,
  closeAll,
  pools
};
