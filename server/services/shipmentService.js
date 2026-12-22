import { Customer, Order, Shipment } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateDocCode } from '../utils/codeGenerator.js';
import { ORDER_STATUSES, SHIPMENT_STATUSES } from '../utils/constants.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from './auditService.js';

const ALLOWED_SHIPMENT_TRANSITIONS = {
  [SHIPMENT_STATUSES.PENDING]: [
    SHIPMENT_STATUSES.PACKED,
    SHIPMENT_STATUSES.DISPATCHED,
    SHIPMENT_STATUSES.CANCELLED,
  ],
  [SHIPMENT_STATUSES.PACKED]: [
    SHIPMENT_STATUSES.DISPATCHED,
    SHIPMENT_STATUSES.CANCELLED,
  ],
  [SHIPMENT_STATUSES.DISPATCHED]: [
    SHIPMENT_STATUSES.IN_TRANSIT,
    SHIPMENT_STATUSES.OUT_FOR_DELIVERY,
    SHIPMENT_STATUSES.DELIVERED,
    SHIPMENT_STATUSES.CANCELLED,
  ],
  [SHIPMENT_STATUSES.IN_TRANSIT]: [
    SHIPMENT_STATUSES.OUT_FOR_DELIVERY,
    SHIPMENT_STATUSES.DELIVERED,
  ],
  [SHIPMENT_STATUSES.OUT_FOR_DELIVERY]: [
    SHIPMENT_STATUSES.DELIVERED,
  ],
  [SHIPMENT_STATUSES.DELIVERED]: [],
  [SHIPMENT_STATUSES.CANCELLED]: [],
};

function formatAddress(addr) {
  if (!addr) return '';
  return [addr.line1, addr.line2, addr.city, addr.state, addr.postalCode, addr.country]
    .filter(Boolean)
    .join(', ');
}

export async function createShipment(payload, organizationId, actor, ipAddress) {
  const order = await Order.findOne({ _id: payload.orderId, organizationId });
  if (!order) {
    throw new AppError('Order not found in this organization.', 404, 'ORDER_NOT_FOUND');
  }

  const shippableStatuses = [
    ORDER_STATUSES.CONFIRMED,
    ORDER_STATUSES.PROCESSING,
    ORDER_STATUSES.PACKED,
    ORDER_STATUSES.SHIPPED,
  ];
  if (!shippableStatuses.includes(order.status)) {
    throw new AppError(
      `Cannot create shipment for order in status "${order.status}". Confirm the order first.`,
      400,
      'ORDER_NOT_READY_FOR_SHIPMENT'
    );
  }

  const customer = await Customer.findOne({
    _id: order.customerId,
    organizationId,
  }).select('address businessName');

  const trackingNumber = generateDocCode('TRK', 4);

  const shipment = await Shipment.create({
    organizationId,
    trackingNumber,
    orderId: order._id,
    customerId: order.customerId,
    deliveryPartner: payload.deliveryPartner || {},
    shippingAddress: payload.shippingAddress || formatAddress(customer?.address),
    status: SHIPMENT_STATUSES.PENDING,
    estimatedDeliveryDate: payload.estimatedDeliveryDate
      ? new Date(payload.estimatedDeliveryDate)
      : order.expectedDeliveryDate || null,
    notes: payload.notes || '',
    statusHistory: [
      {
        status: SHIPMENT_STATUSES.PENDING,
        note: 'Shipment created and awaiting dispatch.',
        updatedBy: actor._id,
        timestamp: new Date(),
      },
    ],
    createdBy: actor._id,
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'SHIPMENT_CREATED',
    entity: 'SHIPMENT',
    entityId: shipment._id,
    details: {
      trackingNumber: shipment.trackingNumber,
      orderNumber: order.orderNumber,
      driverName: shipment.deliveryPartner?.driverName || '',
    },
    ipAddress,
  });

  return shipment;
}

export async function listShipments(query, organizationId) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { organizationId };

  if (query.status) filter.status = query.status;
  if (query.orderId) filter.orderId = query.orderId;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { trackingNumber: regex },
      { 'deliveryPartner.driverName': regex },
      { 'deliveryPartner.carrierName': regex },
      { 'deliveryPartner.vehicleNumber': regex },
    ];
  }

  const [items, total] = await Promise.all([
    Shipment.find(filter)
      .populate('orderId', 'orderNumber status grandTotal')
      .populate('customerId', 'businessName customerCode phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Shipment.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getShipmentById(shipmentId, organizationId) {
  const shipment = await Shipment.findOne({ _id: shipmentId, organizationId })
    .populate('orderId', 'orderNumber status grandTotal items')
    .populate('customerId', 'businessName customerCode contactPerson phone address')
    .populate('statusHistory.updatedBy', 'name email role');

  if (!shipment) {
    throw new AppError('Shipment not found.', 404, 'SHIPMENT_NOT_FOUND');
  }
  return shipment;
}

export async function updateShipmentStatus(
  shipmentId,
  { status: nextStatus, note },
  organizationId,
  actor,
  ipAddress
) {
  const shipment = await Shipment.findOne({ _id: shipmentId, organizationId });
  if (!shipment) {
    throw new AppError('Shipment not found.', 404, 'SHIPMENT_NOT_FOUND');
  }

  const allowed = ALLOWED_SHIPMENT_TRANSITIONS[shipment.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new AppError(
      `Cannot transition shipment from "${shipment.status}" to "${nextStatus}".`,
      400,
      'INVALID_STATUS_TRANSITION'
    );
  }

  const previousStatus = shipment.status;
  shipment.status = nextStatus;

  if (nextStatus === SHIPMENT_STATUSES.DISPATCHED && !shipment.dispatchedAt) {
    shipment.dispatchedAt = new Date();
  }
  if (nextStatus === SHIPMENT_STATUSES.DELIVERED && !shipment.deliveredAt) {
    shipment.deliveredAt = new Date();
  }

  shipment.statusHistory.push({
    status: nextStatus,
    note: note || `Status updated to ${nextStatus}.`,
    updatedBy: actor._id,
    timestamp: new Date(),
  });

  await shipment.save();

  // Keep linked order lifecycle synchronized
  if (nextStatus === SHIPMENT_STATUSES.PACKED) {
    await Order.updateOne(
      { _id: shipment.orderId, organizationId, status: { $in: [ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.PROCESSING] } },
      { status: ORDER_STATUSES.PACKED }
    );
  } else if (
    nextStatus === SHIPMENT_STATUSES.DISPATCHED ||
    nextStatus === SHIPMENT_STATUSES.IN_TRANSIT ||
    nextStatus === SHIPMENT_STATUSES.OUT_FOR_DELIVERY
  ) {
    await Order.updateOne(
      {
        _id: shipment.orderId,
        organizationId,
        status: { $in: [ORDER_STATUSES.CONFIRMED, ORDER_STATUSES.PROCESSING, ORDER_STATUSES.PACKED] },
      },
      { status: ORDER_STATUSES.SHIPPED }
    );
  } else if (nextStatus === SHIPMENT_STATUSES.DELIVERED) {
    await Order.updateOne(
      { _id: shipment.orderId, organizationId, status: { $ne: ORDER_STATUSES.CANCELLED } },
      { status: ORDER_STATUSES.DELIVERED }
    );
  }

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'SHIPMENT_STATUS_UPDATED',
    entity: 'SHIPMENT',
    entityId: shipment._id,
    details: {
      trackingNumber: shipment.trackingNumber,
      previousStatus,
      newStatus: nextStatus,
      ...(note ? { note } : {}),
    },
    ipAddress,
  });

  return shipment;
}

export async function updateDeliveryPartner(
  shipmentId,
  deliveryPartner,
  organizationId,
  actor,
  ipAddress
) {
  const shipment = await Shipment.findOneAndUpdate(
    { _id: shipmentId, organizationId },
    { deliveryPartner },
    { new: true, runValidators: true }
  );
  if (!shipment) {
    throw new AppError('Shipment not found.', 404, 'SHIPMENT_NOT_FOUND');
  }

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'SHIPMENT_PARTNER_UPDATED',
    entity: 'SHIPMENT',
    entityId: shipment._id,
    details: {
      trackingNumber: shipment.trackingNumber,
      driverName: deliveryPartner.driverName || '',
      vehicleNumber: deliveryPartner.vehicleNumber || '',
    },
    ipAddress,
  });

  return shipment;
}
