import * as organizationService from '../services/organizationService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/response.js';

export const createOrganization = asyncHandler(async (req, res) => {
  const org = await organizationService.createOrganization(req.body, req.user, req.ip);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Organization created successfully.',
    data: org,
  });
});

export const listOrganizations = asyncHandler(async (req, res) => {
  const { items, meta } = await organizationService.listOrganizations(req.query);
  return sendSuccess(res, {
    message: 'Organizations fetched.',
    data: items,
    meta,
  });
});

export const getCurrentOrganization = asyncHandler(async (req, res) => {
  if (!req.user.organizationId) {
    throw new AppError(
      'Platform SUPER_ADMIN is not bound to a single organization.',
      400,
      'NO_TENANT_BOUND'
    );
  }
  const org = await organizationService.getOrganizationById(req.user.organizationId);
  return sendSuccess(res, {
    message: 'Current organization fetched.',
    data: org,
  });
});

export const getOrganizationById = asyncHandler(async (req, res) => {
  const org = await organizationService.getOrganizationById(req.params.id);
  return sendSuccess(res, {
    message: 'Organization fetched.',
    data: org,
  });
});

export const updateOrganization = asyncHandler(async (req, res) => {
  const org = await organizationService.updateOrganization(
    req.params.id,
    req.body,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Organization updated successfully.',
    data: org,
  });
});

export const setOrganizationStatus = asyncHandler(async (req, res) => {
  const org = await organizationService.setOrganizationStatus(
    req.params.id,
    req.body.isActive,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: `Organization ${org.isActive ? 'activated' : 'deactivated'} successfully.`,
    data: org,
  });
});
