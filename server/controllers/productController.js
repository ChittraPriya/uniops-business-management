import * as productService from '../services/productService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Product created successfully.',
    data: product,
  });
});

export const listProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await productService.listProducts(
    req.query,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Products fetched.',
    data: items,
    meta,
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await productService.getProductById(
    req.params.id,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Product details fetched.',
    data: product,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(
    req.params.id,
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Product updated successfully.',
    data: product,
  });
});
