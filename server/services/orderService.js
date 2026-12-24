import { Customer, Invoice, Order, Organization, Product } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateDocCode } from '../utils/codeGenerator.js';
import {
  INVENTORY_TX_TYPES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  ROLES,
} from '../utils/constants.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { runWithOptionalTransaction } from '../utils/transactionHelper.js';
import { recordAuditLog } from './auditService.js';
import { applyAtomicStockChange } from './inventoryService.js';
import { createInvoiceForConfirmedOrder } from './invoiceService.js';

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

const ALLOWED_TRANSITIONS = {
  [ORDER_STATUSES.DRAFT]: [ORDER_STATUSES.PENDING, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.PENDING]: [ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.CONFIRMED]: [ORDER_STATUSES.PROCESSING, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.PROCESSING]: [ORDER_STATUSES.PACKED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.PACKED]: [ORDER_STATUSES.SHIPPED, ORDER_STATUSES.CANCELLED],
  [ORDER_STATUSES.SHIPPED]: [ORDER_STATUSES.DELIVERED],
  [ORDER_STATUSES.DELIVERED]: [],
  [ORDER_STATUSES.CANCELLED]: [],
};

export async function createOrder(payload, organizationId, actor, ipAddress) {
  const [customer, organization] = await Promise.all([
    Customer.findOne({ _id: payload.customerId, organizationId, isArchived: false }),
    Organization.findById(organizationId).select('orderPrefix'),
  ]);

  if (!customer) {
    throw new AppError(
      'Active customer not found in this organization.',
      404,
      'CUSTOMER_NOT_FOUND'
    );
  }
  if (
    actor.role === ROLES.SALES_EXECUTIVE &&
    customer.assignedSalesExecutiveId?.toString() !== actor._id.toString()
  ) {
    throw new AppError('Customer is not assigned to this Sales Executive.', 404, 'CUSTOMER_NOT_FOUND');
  }

  // Merge duplicate product lines safely
  const merged = new Map();
  for (const line of payload.items) {
    const existing = merged.get(line.productId);
    if (existing) {
      existing.quantity += line.quantity;
      existing.discountPercent = Math.max(existing.discountPercent, line.discountPercent || 0);
    } else {
      merged.set(line.productId, {
        productId: line.productId,
        quantity: line.quantity,
        discountPercent: line.discountPercent || 0,
      });
    }
  }

  const productIds = Array.from(merged.keys());
  const products = await Product.find({
    _id: { $in: productIds },
    organizationId,
    isActive: true,
  });

  if (products.length !== productIds.length) {
    throw new AppError(
      'One or more products were not found or are inactive in this organization.',
      400,
      'INVALID_PRODUCTS'
    );
  }

  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  let subtotal = 0;
  let discountTotal = 0;
  let taxableTotal = 0;
  let gstTotal = 0;

  const computedItems = [];
  for (const line of merged.values()) {
    const prod = productMap.get(line.productId);
    if (prod.stockQuantity < line.quantity) {
      throw new AppError(
        `Insufficient stock for ${prod.sku} (${prod.name}). Available: ${prod.stockQuantity}, requested: ${line.quantity}.`,
        400,
        'INSUFFICIENT_STOCK'
      );
    }

    const lineSubtotal = round2(prod.sellingPrice * line.quantity);
    const discountAmount = round2(lineSubtotal * (line.discountPercent / 100));
    const taxableAmount = round2(lineSubtotal - discountAmount);
    const gstAmount = round2(taxableAmount * (prod.gstPercent / 100));
    const lineTotal = round2(taxableAmount + gstAmount);

    subtotal += lineSubtotal;
    discountTotal += discountAmount;
    taxableTotal += taxableAmount;
    gstTotal += gstAmount;

    computedItems.push({
      productId: prod._id,
      sku: prod.sku,
      productName: prod.name,
      unit: prod.unit,
      unitsPerCarton: prod.unitsPerCarton,
      quantity: line.quantity,
      unitPrice: prod.sellingPrice,
      discountPercent: line.discountPercent,
      discountAmount,
      taxableAmount,
      gstPercent: prod.gstPercent,
      gstAmount,
      lineTotal,
    });
  }

  const grandTotal = round2(taxableTotal + gstTotal);
  const orderNumber = generateDocCode(organization?.orderPrefix || 'SO', 3);

  const order = await Order.create({
    organizationId,
    orderNumber,
    customerId: customer._id,
    items: computedItems,
    subtotal: round2(subtotal),
    discountTotal: round2(discountTotal),
    taxableTotal: round2(taxableTotal),
    gstTotal: round2(gstTotal),
    grandTotal,
    status: payload.asDraft ? ORDER_STATUSES.DRAFT : ORDER_STATUSES.PENDING,
    notes: payload.notes || '',
    expectedDeliveryDate: payload.expectedDeliveryDate
      ? new Date(payload.expectedDeliveryDate)
      : null,
    createdBy: actor._id,
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'ORDER_CREATED',
    entity: 'ORDER',
    entityId: order._id,
    details: {
      orderNumber: order.orderNumber,
      customer: customer.businessName,
      grandTotal: order.grandTotal,
      itemCount: computedItems.length,
    },
    ipAddress,
  });

  return order;
}

export async function confirmOrder(orderId, organizationId, actor, ipAddress) {
  if (![ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN].includes(actor.role)) {
    throw new AppError('You do not have permission to confirm orders.', 403, 'FORBIDDEN');
  }
  const result = await runWithOptionalTransaction(async (session) => {
    const order = await Order.findOne({ _id: orderId, organizationId }).session(
      session || null
    );
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }
    if (
      order.stockDeducted ||
      ![ORDER_STATUSES.DRAFT, ORDER_STATUSES.PENDING].includes(order.status)
    ) {
      throw new AppError(
        `Order ${order.orderNumber} cannot be confirmed from status "${order.status}".`,
        400,
        'INVALID_ORDER_STATE'
      );
    }

    const [customer, organization] = await Promise.all([
      Customer.findOne({ _id: order.customerId, organizationId }).session(session || null),
      Organization.findById(organizationId).session(session || null),
    ]);
    if (!customer) {
      throw new AppError('Customer record missing for this order.', 404, 'CUSTOMER_NOT_FOUND');
    }

    const deductedLines = [];
    try {
      for (const item of order.items) {
        await applyAtomicStockChange({
          organizationId,
          productId: item.productId,
          quantityChange: -item.quantity,
          type: INVENTORY_TX_TYPES.ORDER_CONFIRMATION,
          referenceType: 'ORDER',
          referenceId: order._id,
          reason: `Confirmed order ${order.orderNumber}`,
          performedBy: actor._id,
          session,
        });
        deductedLines.push(item);
      }

      const invoice = await createInvoiceForConfirmedOrder({
        order,
        customer,
        organization,
        actor,
        session,
      });

      order.status = ORDER_STATUSES.CONFIRMED;
      order.stockDeducted = true;
      order.confirmedBy = actor._id;
      order.confirmedAt = new Date();
      order.invoiceId = invoice._id;
      await order.save(session ? { session } : {});

      await Customer.updateOne(
        { _id: customer._id, organizationId },
        { $inc: { outstandingBalance: order.grandTotal } },
        session ? { session } : {}
      );

      return { order, invoice };
    } catch (err) {
      // Explicit compensating rollback for standalone MongoDB servers without transactions
      if (!session && deductedLines.length > 0) {
        for (const item of deductedLines) {
          await applyAtomicStockChange({
            organizationId,
            productId: item.productId,
            quantityChange: item.quantity,
            type: INVENTORY_TX_TYPES.ORDER_CANCELLATION_RESTORE,
            referenceType: 'ORDER',
            referenceId: order._id,
            reason: `Rollback failed confirmation of ${order.orderNumber}`,
            performedBy: actor._id,
          });
        }
      }
      throw err;
    }
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'ORDER_CONFIRMED',
    entity: 'ORDER',
    entityId: result.order._id,
    details: {
      orderNumber: result.order.orderNumber,
      invoiceNumber: result.invoice.invoiceNumber,
      grandTotal: result.order.grandTotal,
    },
    ipAddress,
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'INVOICE_GENERATED',
    entity: 'INVOICE',
    entityId: result.invoice._id,
    details: {
      invoiceNumber: result.invoice.invoiceNumber,
      orderNumber: result.order.orderNumber,
      grandTotal: result.invoice.grandTotal,
    },
    ipAddress,
  });

  return result;
}

export async function updateOrderStatus(orderId, payload, organizationId, actor, ipAddress) {
  const { status: nextStatus, cancellationReason } = payload;

  if (
    ![ROLES.SUPER_ADMIN, ROLES.BUSINESS_ADMIN, ROLES.INVENTORY_MANAGER].includes(actor.role)
  ) {
    throw new AppError('You do not have permission to change order status.', 403, 'FORBIDDEN');
  }
  if (
    actor.role === ROLES.INVENTORY_MANAGER &&
    ![ORDER_STATUSES.PROCESSING, ORDER_STATUSES.PACKED].includes(nextStatus)
  ) {
    throw new AppError('Inventory Managers may only prepare confirmed orders.', 403, 'FORBIDDEN');
  }

  const updated = await runWithOptionalTransaction(async (session) => {
    const order = await Order.findOne({ _id: orderId, organizationId }).session(
      session || null
    );
    if (!order) {
      throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    }

    const allowed = ALLOWED_TRANSITIONS[order.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new AppError(
        `Cannot transition order from "${order.status}" to "${nextStatus}".`,
        400,
        'INVALID_STATUS_TRANSITION'
      );
    }

    const previousStatus = order.status;
    order.status = nextStatus;

    if (nextStatus === ORDER_STATUSES.CANCELLED) {
      order.cancelledBy = actor._id;
      order.cancelledAt = new Date();
      order.cancellationReason = cancellationReason || 'Cancelled by authorized user';

      if (order.stockDeducted) {
        for (const item of order.items) {
          await applyAtomicStockChange({
            organizationId,
            productId: item.productId,
            quantityChange: item.quantity,
            type: INVENTORY_TX_TYPES.ORDER_CANCELLATION_RESTORE,
            referenceType: 'ORDER',
            referenceId: order._id,
            reason: `Stock restored on cancellation of ${order.orderNumber}`,
            performedBy: actor._id,
            session,
          });
        }
        order.stockDeducted = false;
      }

      if (order.invoiceId) {
        const invoice = await Invoice.findOne({
          _id: order.invoiceId,
          organizationId,
        }).session(session || null);
        if (invoice && invoice.paymentStatus !== PAYMENT_STATUSES.VOID) {
          const unpaidDelta = invoice.balanceDue;
          invoice.paymentStatus = PAYMENT_STATUSES.VOID;
          invoice.balanceDue = 0;
          await invoice.save(session ? { session } : {});

          if (unpaidDelta > 0) {
            await Customer.updateOne(
              { _id: order.customerId, organizationId },
              [
                {
                  $set: {
                    outstandingBalance: {
                      $max: [0, { $subtract: ['$outstandingBalance', unpaidDelta] }],
                    },
                  },
                },
              ],
              session ? { session } : {}
            );
          }
        }
      }
    }

    await order.save(session ? { session } : {});
    return { order, previousStatus };
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: nextStatus === ORDER_STATUSES.CANCELLED ? 'ORDER_CANCELLED' : 'ORDER_STATUS_UPDATED',
    entity: 'ORDER',
    entityId: updated.order._id,
    details: {
      orderNumber: updated.order.orderNumber,
      previousStatus: updated.previousStatus,
      newStatus: nextStatus,
      ...(cancellationReason ? { cancellationReason } : {}),
    },
    ipAddress,
  });

  return updated.order;
}

export async function listOrders(query, organizationId, actor) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { organizationId };

  if (actor?.role === ROLES.SALES_EXECUTIVE) {
    const assignedCustomers = await Customer.find({
      organizationId,
      assignedSalesExecutiveId: actor._id,
    }).distinct('_id');
    filter.customerId = { $in: assignedCustomers };
  }

  if (query.status) filter.status = query.status;
  if (query.customerId) {
    if (actor?.role === ROLES.SALES_EXECUTIVE) {
      const assigned = filter.customerId.$in.some(
        (customerId) => customerId.toString() === query.customerId
      );
      filter.customerId = assigned ? query.customerId : { $in: [] };
    } else {
      filter.customerId = query.customerId;
    }
  }
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) filter.createdAt.$lte = new Date(query.endDate);
  }
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.orderNumber = regex;
  }

  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate('customerId', 'businessName customerCode phone')
      .populate('invoiceId', 'invoiceNumber paymentStatus')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getOrderById(orderId, organizationId, actor) {
  const filter = { _id: orderId, organizationId };
  if (actor?.role === ROLES.SALES_EXECUTIVE) {
    const assignedCustomers = await Customer.find({
      organizationId,
      assignedSalesExecutiveId: actor._id,
    }).distinct('_id');
    filter.customerId = { $in: assignedCustomers };
  }
  const order = await Order.findOne(filter)
    .populate('customerId', 'businessName customerCode contactPerson phone email gstin address')
    .populate('invoiceId', 'invoiceNumber paymentStatus grandTotal balanceDue dueDate')
    .populate('createdBy', 'name email')
    .populate('confirmedBy', 'name email');

  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  return order;
}
