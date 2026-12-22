import http from 'node:http';
import app from './app.js';
import { connectDB, disconnectDB, supportsTransactions } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

let server;

async function startServer() {
  try {
    await connectDB();
    const txSupported = await supportsTransactions();
    if (!txSupported) {
      logger.warn(
        'Connected MongoDB instance is standalone (transactions unavailable). Multi-document writes in later phases will use safe atomic updates with rollback handling.'
      );
    }

    server = http.createServer(app);
    server.listen(env.port, () => {
      logger.info(
        `UniOps backend listening on http://localhost:${env.port} (${env.nodeEnv})`
      );
      logger.info(`Health check: http://localhost:${env.port}${env.apiPrefix}/health`);
      logger.info(`Allowed CORS origins: ${env.allowedOrigins.join(', ')}`);
    });
  } catch (err) {
    logger.error('Failed to start UniOps backend server', { message: err.message });
    await disconnectDB();
    process.exit(1);
  }
}

async function shutdown(signal) {
  logger.warn(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      logger.info('HTTP server and MongoDB connection closed cleanly.');
      process.exit(0);
    });
    // Force exit if connections hang past 10 seconds
    setTimeout(() => process.exit(1), 10000).unref();
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', {
    message: reason instanceof Error ? reason.message : String(reason),
  });
});
process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception', { message: err.message });
  shutdown('uncaughtException');
});

startServer();
