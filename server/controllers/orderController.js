import * as orderService from '../services/orderService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Sales order created successfully.',
    data: order,
  });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await orderService.listOrders(
    req.query,
    req.tenantOrgId,
    req.user
  );
  return sendSuccess(res, {
    message: 'Sales orders fetched.',
    data: items,
    meta,
  });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id, req.tenantOrgId, req.user);
  return sendSuccess(res, {
    message: 'Order details fetched.',
    data: order,
  });
});

export const confirmOrder = asyncHandler(async (req, res) => {
  const result = await orderService.confirmOrder(
    req.params.id,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Order confirmed, stock deducted, and invoice generated.',
    data: result,
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(
    req.params.id,
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: `Order status updated to ${order.status}.`,
    data: order,
  });
});
