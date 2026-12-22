import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, 'MONGODB_URI is required')
    .refine(
      (val) => val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://'
    ),
  JWT_SECRET: z.string().trim().optional().default(''),
  CLIENT_URL: z
    .string()
    .trim()
    .min(1, 'CLIENT_URL is required')
    .default('http://localhost:5173'),
  API_PREFIX: z.string().trim().default('/api/v1'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const formatted = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  console.error(`[config/env] Invalid environment configuration:\n${formatted}`);
  process.exit(1);
}

const isProduction = parsed.data.NODE_ENV === 'production';

if (isProduction && parsed.data.JWT_SECRET.length < 32) {
  console.error(
    '[config/env] JWT_SECRET must be set to at least 32 characters in production.'
  );
  process.exit(1);
}

let resolvedJwtSecret = parsed.data.JWT_SECRET;
if (!resolvedJwtSecret) {
  resolvedJwtSecret = crypto.randomBytes(32).toString('hex');
  if (parsed.data.NODE_ENV === 'development') {
    console.warn(
      '[config/env] JWT_SECRET is not set. Using a temporary in-memory key for this process; set JWT_SECRET in server/.env before running production auth.'
    );
  }
}

const allowedOrigins = parsed.data.CLIENT_URL.split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

export const env = Object.freeze({
  port: parsed.data.PORT,
  nodeEnv: parsed.data.NODE_ENV,
  isProduction,
  isDevelopment: parsed.data.NODE_ENV === 'development',
  isTest: parsed.data.NODE_ENV === 'test',
  mongodbUri: parsed.data.MONGODB_URI,
  jwtSecret: resolvedJwtSecret,
  allowedOrigins,
  apiPrefix: parsed.data.API_PREFIX,
});
