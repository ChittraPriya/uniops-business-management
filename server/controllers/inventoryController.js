import * as inventoryService from '../services/inventoryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const stockIn = asyncHandler(async (req, res) => {
  const result = await inventoryService.stockIn(
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Stock received and ledger updated.',
    data: result,
  });
});

export const stockOut = asyncHandler(async (req, res) => {
  const result = await inventoryService.stockOut(
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Stock deducted and ledger updated.',
    data: result,
  });
});

export const adjustStock = asyncHandler(async (req, res) => {
  const result = await inventoryService.adjustStock(
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Stock adjustment recorded.',
    data: result,
  });
});

export const listLowStock = asyncHandler(async (req, res) => {
  const { items, meta } = await inventoryService.listLowStockProducts(
    req.query,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Low-stock products fetched.',
    data: items,
    meta,
  });
});

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await inventoryService.getInventorySummary(req.tenantOrgId);
  return sendSuccess(res, {
    message: 'Inventory summary fetched.',
    data: summary,
  });
});

export const listTransactions = asyncHandler(async (req, res) => {
  const { items, meta } = await inventoryService.listTransactions(
    req.query,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Inventory transaction history fetched.',
    data: items,
    meta,
  });
});
