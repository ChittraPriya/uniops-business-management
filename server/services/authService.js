import { Organization, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { ROLES } from '../utils/constants.js';
import { signAccessToken } from '../utils/jwt.js';
import { recordAuditLog } from './auditService.js';

export async function setupInitialSuperAdmin(payload, ipAddress) {
  const existing = await User.exists({ role: ROLES.SUPER_ADMIN });
  if (existing) {
    throw new AppError(
      'Initial SUPER_ADMIN setup is already completed. Use /api/v1/auth/login.',
      409,
      'SETUP_ALREADY_COMPLETED'
    );
  }

  const emailTaken = await User.exists({ email: payload.email.toLowerCase() });
  if (emailTaken) {
    throw new AppError('A user with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await User.hashPassword(payload.password);
  const user = await User.create({
    organizationId: null,
    name: payload.name,
    email: payload.email.toLowerCase(),
    phone: payload.phone || '',
    passwordHash,
    role: ROLES.SUPER_ADMIN,
    isActive: true,
  });

  await recordAuditLog({
    organizationId: null,
    userId: user._id,
    action: 'BOOTSTRAP_SUPER_ADMIN',
    entity: 'USER',
    entityId: user._id,
    details: { email: user.email, role: user.role },
    ipAddress,
  });

  const token = signAccessToken(user);
  return { user: user.toJSON(), token };
}

export async function loginWithPassword({ email, password }, ipAddress) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new AppError('Your account has been deactivated.', 403, 'ACCOUNT_INACTIVE');
  }

  let organization = null;
  if (user.role !== ROLES.SUPER_ADMIN) {
    organization = await Organization.findById(user.organizationId).select(
      'name code currency isActive invoicePrefix orderPrefix'
    );
    if (!organization || !organization.isActive) {
      throw new AppError(
        'Your organization is inactive or unavailable.',
        403,
        'ORGANIZATION_INACTIVE'
      );
    }
  }

  user.lastLoginAt = new Date();
  await user.save();

  await recordAuditLog({
    organizationId: user.organizationId,
    userId: user._id,
    action: 'USER_LOGIN',
    entity: 'USER',
    entityId: user._id,
    details: { email: user.email, role: user.role },
    ipAddress,
  });

  const token = signAccessToken(user);
  return {
    token,
    user: user.toJSON(),
    organization,
  };
}

export async function getCurrentUserProfile(userId) {
  const user = await User.findById(userId).populate(
    'organizationId',
    'name code currency gstin invoicePrefix orderPrefix isActive'
  );
  if (!user) {
    throw new AppError('User not found.', 404, 'USER_NOT_FOUND');
  }
  return user.toJSON();
}

export async function recordLogout(user, ipAddress) {
  await recordAuditLog({
    organizationId: user.organizationId,
    userId: user._id,
    action: 'USER_LOGOUT',
    entity: 'USER',
    entityId: user._id,
    details: { email: user.email },
    ipAddress,
  });
}
