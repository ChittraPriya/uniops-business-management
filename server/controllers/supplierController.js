import * as supplierService from '../services/supplierService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await supplierService.createSupplier(
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Supplier created successfully.',
    data: supplier,
  });
});

export const listSuppliers = asyncHandler(async (req, res) => {
  const { items, meta } = await supplierService.listSuppliers(
    req.query,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Suppliers fetched.',
    data: items,
    meta,
  });
});

export const getSupplierById = asyncHandler(async (req, res) => {
  const supplier = await supplierService.getSupplierById(
    req.params.id,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Supplier details fetched.',
    data: supplier,
  });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await supplierService.updateSupplier(
    req.params.id,
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Supplier updated successfully.',
    data: supplier,
  });
});
