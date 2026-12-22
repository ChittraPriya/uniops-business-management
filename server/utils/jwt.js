import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const TOKEN_EXPIRY = env.isProduction ? '8h' : '24h';

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      organizationId: user.organizationId ? user.organizationId.toString() : null,
    },
    env.jwtSecret,
    {
      expiresIn: TOKEN_EXPIRY,
      issuer: 'uniops-api',
      audience: 'uniops-client',
    }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, {
    issuer: 'uniops-api',
    audience: 'uniops-client',
  });
}
