import { Router } from 'express';
import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

router.get('/', (_req, res) => {
  const db = getDatabaseStatus();
  const isHealthy = db.readyState === 1;

  return sendSuccess(res, {
    statusCode: isHealthy ? 200 : 503,
    message: isHealthy
      ? 'UniOps API server is running and connected to MongoDB'
      : 'UniOps API server is running, awaiting MongoDB connection',
    data: {
      service: 'uniops-api',
      version: 'v1',
      environment: env.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: db,
    },
  });
});

export default router;
