import crypto from 'node:crypto';

export function generateDocCode(prefix, byteLength = 3) {
  const cleanPrefix = String(prefix || 'DOC')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  const random = crypto.randomBytes(byteLength).toString('hex').toUpperCase();
  return `${cleanPrefix}-${random}`;
}
