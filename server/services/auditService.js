import { AuditLog } from '../models/index.js';
import { logger } from '../utils/logger.js';

const REDACTED_KEYS = new Set(['password', 'passwordHash', 'token', 'jwt', 'authorization']);

function sanitizeDetails(input) {
  if (!input || typeof input !== 'object') return {};
  const cleaned = {};
  for (const [key, value] of Object.entries(input)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

export async function recordAuditLog({
  organizationId = null,
  userId,
  action,
  entity,
  entityId = null,
  details = {},
  ipAddress = '',
}) {
  if (!userId || !action || !entity) return null;

  try {
    return await AuditLog.create({
      organizationId: organizationId || null,
      userId,
      action,
      entity,
      entityId: entityId || null,
      details: sanitizeDetails(details),
      ipAddress: ipAddress || '',
      timestamp: new Date(),
    });
  } catch (err) {
    // Audit write failures should be logged without breaking primary business operations
    logger.warn('Failed to write audit log entry', {
      action,
      entity,
      message: err.message,
    });
    return null;
  }
}
