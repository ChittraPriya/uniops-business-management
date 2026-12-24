import mongoose from 'mongoose';
import { Organization } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { ROLES } from '../utils/constants.js';

/**
 * Enforces strict multi-tenant scoping:
 * - For normal tenant users, organizationId is ALWAYS derived from req.user.organizationId.
 *   Any organizationId sent by the client in body/query/headers is ignored/rejected.
 * - For SUPER_ADMIN, an explicit organizationId can be selected via x-organization-id
 *   header or query.organizationId for tenant-scoped inspection/management.
 */
export async function requireTenantScope(req, _res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'AUTH_REQUIRED'));
  }

  if (req.user.role === ROLES.SUPER_ADMIN) {
    const requestedOrgId =
      req.headers['x-organization-id'] || req.query.organizationId || null;

    if (!requestedOrgId) {
      return next(
        new AppError(
          'SUPER_ADMIN must specify an organization via x-organization-id header or organizationId query parameter.',
          400,
          'TENANT_REQUIRED'
        )
      );
    }
    if (!mongoose.Types.ObjectId.isValid(String(requestedOrgId))) {
      return next(new AppError('Invalid organizationId format.', 400, 'INVALID_ID'));
    }
    let org;
    try {
      org = await Organization.findById(requestedOrgId).select('_id isActive');
    } catch (err) {
      return next(err);
    }
    if (!org) {
      return next(new AppError('Organization not found.', 404, 'ORGANIZATION_NOT_FOUND'));
    }
    if (!org.isActive) {
      return next(new AppError('Organization is inactive.', 403, 'ORGANIZATION_INACTIVE'));
    }
    req.tenantOrgId = org._id;
    return next();
  }

  if (!req.user.organizationId) {
    return next(new AppError('Tenant context missing for user.', 403, 'TENANT_MISSING'));
  }

  // Always derive tenant ID from the authenticated database user record
  req.tenantOrgId = new mongoose.Types.ObjectId(req.user.organizationId);
  return next();
}

export function buildTenantFilter(req, extra = {}) {
  return {
    ...extra,
    organizationId: req.tenantOrgId,
  };
}
