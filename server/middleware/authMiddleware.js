import { Organization, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { ROLES } from '../utils/constants.js';
import { verifyAccessToken } from '../utils/jwt.js';

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError(
        'Authentication token missing. Provide Authorization: Bearer <token>.',
        401,
        'AUTH_REQUIRED'
      );
    }

    const token = header.slice(7).trim();
    if (!token) {
      throw new AppError('Authentication token is empty.', 401, 'AUTH_REQUIRED');
    }

    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError('Invalid or expired authentication token.', 401, 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new AppError('Authenticated user account no longer exists.', 401, 'USER_NOT_FOUND');
    }
    if (!user.isActive) {
      throw new AppError('Your account has been deactivated.', 403, 'ACCOUNT_INACTIVE');
    }

    if (user.role !== ROLES.SUPER_ADMIN) {
      if (!user.organizationId) {
        throw new AppError(
          'User is not assigned to an organization.',
          403,
          'TENANT_MISSING'
        );
      }
      const org = await Organization.findById(user.organizationId).select('isActive name code');
      if (!org || !org.isActive) {
        throw new AppError(
          'Your organization is inactive or unavailable.',
          403,
          'ORGANIZATION_INACTIVE'
        );
      }
      req.organization = org;
    }

    req.user = user;
    req.organizationId = user.organizationId ? user.organizationId.toString() : null;
    next();
  } catch (err) {
    next(err);
  }
}

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401, 'AUTH_REQUIRED'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action.',
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}
