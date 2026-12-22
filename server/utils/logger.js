import { env } from '../config/env.js';

function formatLog(level, message, meta) {
  const timestamp = new Date().toISOString();
  const base = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
  if (!meta) return base;
  return `${base} ${JSON.stringify(meta)}`;
}

export const logger = {
  info(message, meta) {
    if (!env.isTest) console.log(formatLog('info', message, meta));
  },
  warn(message, meta) {
    if (!env.isTest) console.warn(formatLog('warn', message, meta));
  },
  error(message, meta) {
    console.error(formatLog('error', message, meta));
  },
};
