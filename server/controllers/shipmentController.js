import * as shipmentService from '../services/shipmentService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const createShipment = asyncHandler(async (req, res) => {
  const shipment = await shipmentService.createShipment(
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: `Shipment ${shipment.trackingNumber} created.`,
    data: shipment,
  });
});

export const listShipments = asyncHandler(async (req, res) => {
  const { items, meta } = await shipmentService.listShipments(
    req.query,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Shipments fetched.',
    data: items,
    meta,
  });
});

export const getShipmentById = asyncHandler(async (req, res) => {
  const shipment = await shipmentService.getShipmentById(
    req.params.id,
    req.tenantOrgId
  );
  return sendSuccess(res, {
    message: 'Shipment fetched.',
    data: shipment,
  });
});

export const updateShipmentStatus = asyncHandler(async (req, res) => {
  const shipment = await shipmentService.updateShipmentStatus(
    req.params.id,
    req.body,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: `Shipment status updated to ${shipment.status}.`,
    data: shipment,
  });
});

export const updateDeliveryPartner = asyncHandler(async (req, res) => {
  const shipment = await shipmentService.updateDeliveryPartner(
    req.params.id,
    req.body.deliveryPartner,
    req.tenantOrgId,
    req.user,
    req.ip
  );
  return sendSuccess(res, {
    message: 'Delivery partner details updated.',
    data: shipment,
  });
});
