require('dotenv').config();
const app                = require('./app');
const { testConnection, closePool } = require('./config/database');
const logger             = require('./utils/logger');

const PORT = parseInt(process.env.PORT || '3000');

const start = async () => {
  try {
    await testConnection();

    const server = app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`   Environment     → ${process.env.NODE_ENV || 'development'}`);
      logger.info(`   Database        → ${process.env.DB_HOST}/${process.env.DB_NAME}`);
      logger.info(`   Allowed Origins → ${process.env.ALLOWED_ORIGINS || 'http://localhost:4200'}`);
    });

    const shutdown = async (signal) => {
      logger.info(`\n${signal} signal received → shutting down gracefully`);
      
      server.close(async () => {
        await closePool();
        logger.info('Server closed');
        process.exit(0);
      });

      // Force shutdown after 10 seconds
      setTimeout(() => {
        logger.error('Forced shutdown');
        process.exit(1);
      }, 10_000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT',  () => shutdown('SIGINT'));
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

start();
