import * as customerService from '../services/customerService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const createCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.createCustomer(
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Customer created successfully.',
    data: customer,
  });
});

export const listCustomers = asyncHandler(async (req, res) => {
  const { items, meta } = await customerService.listCustomers(
    req.query,
    req.tenantOrgId,
    req.user
  );
  return sendSuccess(res, {
    message: 'Customers fetched.',
    data: items,
    meta,
  });
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const data = await customerService.getCustomerWithHistory(
    req.params.id,
    req.tenantOrgId,
    req.user
  );
  return sendSuccess(res, {
    message: 'Customer details fetched.',
    data,
  });
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.updateCustomer(
    req.params.id,
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Customer updated successfully.',
    data: customer,
  });
});

export const deleteCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.archiveCustomer(
    req.params.id,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Customer archived successfully.',
    data: customer,
  });
});
