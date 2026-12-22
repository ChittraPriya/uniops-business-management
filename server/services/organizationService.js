import { Organization } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from './auditService.js';

export async function createOrganization(payload, actor, ipAddress) {
  const existing = await Organization.exists({ code: payload.code.toUpperCase() });
  if (existing) {
    throw new AppError(
      `Organization code "${payload.code}" is already in use.`,
      409,
      'DUPLICATE_ORG_CODE'
    );
  }

  const org = await Organization.create({
    ...payload,
    code: payload.code.toUpperCase(),
    isActive: true,
  });

  await recordAuditLog({
    organizationId: org._id,
    userId: actor._id,
    action: 'ORGANIZATION_CREATED',
    entity: 'ORGANIZATION',
    entityId: org._id,
    details: { name: org.name, code: org.code },
    ipAddress,
  });

  return org;
}

export async function listOrganizations(query) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true';
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { code: regex }, { email: regex }];
  }

  const [items, total] = await Promise.all([
    Organization.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Organization.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getOrganizationById(id) {
  const org = await Organization.findById(id);
  if (!org) {
    throw new AppError('Organization not found.', 404, 'ORGANIZATION_NOT_FOUND');
  }
  return org;
}

export async function updateOrganization(id, payload, actor, ipAddress) {
  const org = await Organization.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!org) {
    throw new AppError('Organization not found.', 404, 'ORGANIZATION_NOT_FOUND');
  }

  await recordAuditLog({
    organizationId: org._id,
    userId: actor._id,
    action: 'ORGANIZATION_UPDATED',
    entity: 'ORGANIZATION',
    entityId: org._id,
    details: { updatedFields: Object.keys(payload) },
    ipAddress,
  });

  return org;
}

export async function setOrganizationStatus(id, isActive, actor, ipAddress) {
  const org = await Organization.findByIdAndUpdate(
    id,
    { isActive },
    { new: true, runValidators: true }
  );
  if (!org) {
    throw new AppError('Organization not found.', 404, 'ORGANIZATION_NOT_FOUND');
  }

  await recordAuditLog({
    organizationId: org._id,
    userId: actor._id,
    action: isActive ? 'ORGANIZATION_ACTIVATED' : 'ORGANIZATION_DEACTIVATED',
    entity: 'ORGANIZATION',
    entityId: org._id,
    details: { isActive },
    ipAddress,
  });

  return org;
}
