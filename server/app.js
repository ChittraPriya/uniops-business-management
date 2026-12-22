import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import apiRouter from './routes/index.js';

const app = express();

// Trust first reverse proxy when deployed behind a load balancer
app.set('trust proxy', 1);

// Remove Express signature header
app.disable('x-powered-by');

// Security headers
app.use(helmet());

// Strict CORS allowlist limited to configured frontend origin(s)
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools (curl, Postman, server-to-server) with no Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (env.allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-organization-id'],
  })
);

// Request logging in non-test environments
if (env.isDevelopment) {
  app.use(morgan('dev'));
} else if (env.isProduction) {
  app.use(morgan('combined'));
}

// Body parsers with payload limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Global rate limiter for API routes
app.use(env.apiPrefix, apiLimiter);

// Versioned REST API
app.use(env.apiPrefix, apiRouter);

// Root info route
app.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'UniOps API — see /api/v1/health for server status.',
  });
});

// 404 & centralized error handlers
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
