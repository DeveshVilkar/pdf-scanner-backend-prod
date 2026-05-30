const mysql  = require('mysql2/promise');
const logger = require('../utils/logger');

let pool;

const getPool = () => {
  if (!pool) {
    pool = mysql.createPool({
      host:               process.env.DB_HOST     || 'localhost',
      port:               parseInt(process.env.DB_PORT || '3306'),
      user:               process.env.DB_USER     || 'root',
      password:           process.env.DB_PASSWORD || '',
      database:           process.env.DB_NAME     || 'shipping_bill_db',
      waitForConnections: true,
      connectionLimit:    process.env.NODE_ENV === 'production' ? 20 : 10,
      queueLimit:         0,
      timezone:           '+05:30',
      dateStrings:        true,
      enableKeepAlive:    true,
      keepAliveInitialDelayMs: 0,
    });
  }
  return pool;
};

const testConnection = async () => {
  try {
    const conn = await getPool().getConnection();
    logger.info(`✓ MySQL connected → ${process.env.DB_HOST}/${process.env.DB_NAME}`);
    conn.release();
  } catch (err) {
    logger.error('✗ MySQL connection failed:', err.message);
    process.exit(1);
  }
};

const closePool = async () => {
  if (pool) {
    await pool.end();
    logger.info('MySQL pool closed');
  }
};

module.exports = { getPool, testConnection, closePool };
