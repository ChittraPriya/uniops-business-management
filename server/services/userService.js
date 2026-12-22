import { Organization, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { ROLES } from '../utils/constants.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from './auditService.js';

function resolveTargetOrgId(actor, requestedOrgId, targetRole) {
  if (actor.role === ROLES.SUPER_ADMIN) {
    if (targetRole === ROLES.SUPER_ADMIN) return null;
    if (!requestedOrgId) {
      throw new AppError(
        'organizationId is required when creating a tenant user.',
        400,
        'ORGANIZATION_REQUIRED'
      );
    }
    return requestedOrgId;
  }

  // BUSINESS_ADMIN can never create SUPER_ADMIN or cross into another tenant
  if (targetRole === ROLES.SUPER_ADMIN) {
    throw new AppError(
      'Only SUPER_ADMIN can assign the SUPER_ADMIN role.',
      403,
      'ROLE_ESCALATION_DENIED'
    );
  }
  return actor.organizationId;
}

export async function createUserAccount(payload, actor, ipAddress) {
  const targetOrgId = resolveTargetOrgId(actor, payload.organizationId, payload.role);

  if (targetOrgId) {
    const org = await Organization.findById(targetOrgId).select('isActive');
    if (!org) {
      throw new AppError('Target organization not found.', 404, 'ORGANIZATION_NOT_FOUND');
    }
    if (!org.isActive) {
      throw new AppError(
        'Cannot add users to an inactive organization.',
        400,
        'ORGANIZATION_INACTIVE'
      );
    }
  }

  const emailTaken = await User.exists({ email: payload.email.toLowerCase() });
  if (emailTaken) {
    throw new AppError('A user with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(payload.password);
  const user = await User.create({
    organizationId: targetOrgId,
    name: payload.name,
    email: payload.email.toLowerCase(),
    phone: payload.phone || '',
    passwordHash,
    role: payload.role,
    isActive: true,
    createdBy: actor._id,
  });

  await recordAuditLog({
    organizationId: user.organizationId,
    userId: actor._id,
    action: 'USER_CREATED',
    entity: 'USER',
    entityId: user._id,
    details: { email: user.email, role: user.role },
    ipAddress,
  });

  return user.toJSON();
}

export async function listUsers(query, actor) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (actor.role === ROLES.SUPER_ADMIN) {
    if (query.organizationId) {
      filter.organizationId = query.organizationId;
    }
  } else {
    // Strictly confine BUSINESS_ADMIN to their own organization
    filter.organizationId = actor.organizationId;
  }

  if (query.role) filter.role = query.role;
  if (query.isActive !== undefined) filter.isActive = query.isActive === 'true';
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .populate('organizationId', 'name code')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

async function findScopedUserOrThrow(userId, actor) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }

  if (actor.role !== ROLES.SUPER_ADMIN) {
    if (
      !user.organizationId ||
      user.organizationId.toString() !== actor.organizationId.toString()
    ) {
      // Return 404 to avoid leaking existence across tenants
      throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
    }
  }
  return user;
}

export async function updateUser(userId, payload, actor, ipAddress) {
  const user = await findScopedUserOrThrow(userId, actor);

  if (payload.name !== undefined) user.name = payload.name;
  if (payload.phone !== undefined) user.phone = payload.phone;
  if (payload.password) {
    user.passwordHash = await User.hashPassword(payload.password);
  }
  await user.save();

  await recordAuditLog({
    organizationId: user.organizationId,
    userId: actor._id,
    action: 'USER_UPDATED',
    entity: 'USER',
    entityId: user._id,
    details: { updatedFields: Object.keys(payload).filter((k) => k !== 'password') },
    ipAddress,
  });

  return user.toJSON();
}

export async function assignUserRole(userId, newRole, actor, ipAddress) {
  const user = await findScopedUserOrThrow(userId, actor);

  if (actor.role !== ROLES.SUPER_ADMIN && newRole === ROLES.SUPER_ADMIN) {
    throw new AppError(
      'Only SUPER_ADMIN can assign the SUPER_ADMIN role.',
      403,
      'ROLE_ESCALATION_DENIED'
    );
  }
  if (user._id.toString() === actor._id.toString() && newRole !== actor.role) {
    throw new AppError('You cannot change your own role.', 400, 'SELF_ROLE_CHANGE');
  }

  const previousRole = user.role;
  user.role = newRole;
  await user.save();

  await recordAuditLog({
    organizationId: user.organizationId,
    userId: actor._id,
    action: 'USER_ROLE_ASSIGNED',
    entity: 'USER',
    entityId: user._id,
    details: { previousRole, newRole },
    ipAddress,
  });

  return user.toJSON();
}

export async function setUserStatus(userId, isActive, actor, ipAddress) {
  const user = await findScopedUserOrThrow(userId, actor);

  if (user._id.toString() === actor._id.toString() && !isActive) {
    throw new AppError('You cannot deactivate your own account.', 400, 'SELF_DEACTIVATION');
  }

  user.isActive = isActive;
  await user.save();

  await recordAuditLog({
    organizationId: user.organizationId,
    userId: actor._id,
    action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    entity: 'USER',
    entityId: user._id,
    details: { isActive },
    ipAddress,
  });

  return user.toJSON();
}
