require('dotenv').config();
const app                = require('./app');
const { testConnection } = require('./config/database');
const logger             = require('./utils/logger');

const PORT = parseInt(process.env.PORT || '3000');

const start = async () => {
  await testConnection();

  const server = app.listen(PORT, () => {
    logger.info(`🚀 Server running  → http://localhost:${PORT}`);
    logger.info(`   ENV             → ${process.env.NODE_ENV || 'development'}`);
    logger.info(`   DB              → ${process.env.DB_HOST}/${process.env.DB_NAME}`);
    logger.info(`   Angular origin  → http://localhost:4200`);
  });

  const shutdown = (signal) => {
    logger.info(`${signal} — shutting down`);
    server.close(() => { logger.info('Server closed'); process.exit(0); });
    setTimeout(() => process.exit(1), 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
  process.on('unhandledRejection', reason => logger.error('Unhandled rejection:', reason));
};

start();