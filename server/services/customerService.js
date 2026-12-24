import { Customer, Order, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateDocCode } from '../utils/codeGenerator.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from './auditService.js';
import { ROLES } from '../utils/constants.js';

async function verifySalesExecutive(userId, organizationId) {
  if (!userId) return;
  const user = await User.findOne({ _id: userId, organizationId }).select('_id role isActive');
  if (!user || user.role !== ROLES.SALES_EXECUTIVE || !user.isActive) {
    throw new AppError(
      'Assigned sales executive not found in this organization.',
      400,
      'INVALID_REFERENCE'
    );
  }
}

export async function createCustomer(payload, organizationId, actor, ipAddress) {
  if (payload.assignedSalesExecutiveId) {
    await verifySalesExecutive(payload.assignedSalesExecutiveId, organizationId);
  }

  const customerCode = payload.customerCode || generateDocCode('CUS');
  const existing = await Customer.exists({ organizationId, customerCode });
  if (existing) {
    throw new AppError(
      `Customer code "${customerCode}" already exists in this organization.`,
      409,
      'DUPLICATE_CUSTOMER_CODE'
    );
  }

  const customer = await Customer.create({
    ...payload,
    organizationId,
    customerCode,
  });

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'CUSTOMER_CREATED',
    entity: 'CUSTOMER',
    entityId: customer._id,
    details: { customerCode: customer.customerCode, businessName: customer.businessName },
    ipAddress,
  });

  return customer;
}

export async function listCustomers(query, organizationId, actor) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { organizationId };
  if (actor?.role === ROLES.SALES_EXECUTIVE) {
    filter.assignedSalesExecutiveId = actor._id;
  }

  if (query.isArchived === 'true') {
    filter.isArchived = true;
  } else if (query.isArchived === 'all') {
    // Include both active and archived
  } else {
    filter.isArchived = false;
  }

  if (query.businessType) {
    filter.businessType = new RegExp(`^${escapeRegex(query.businessType.trim())}$`, 'i');
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { businessName: regex },
      { contactPerson: regex },
      { customerCode: regex },
      { email: regex },
      { phone: regex },
    ];
  }

  const [items, total] = await Promise.all([
    Customer.find(filter)
      .populate('assignedSalesExecutiveId', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Customer.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getCustomerWithHistory(customerId, organizationId, actor) {
  const filter = { _id: customerId, organizationId };
  if (actor?.role === ROLES.SALES_EXECUTIVE) {
    filter.assignedSalesExecutiveId = actor._id;
  }
  const customer = await Customer.findOne(filter).populate(
    'assignedSalesExecutiveId',
    'name email role'
  );
  if (!customer) {
    throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
  }

  const orders = await Order.find({ organizationId, customerId: customer._id })
    .select('orderNumber status grandTotal createdAt expectedDeliveryDate invoiceId')
    .sort({ createdAt: -1 })
    .limit(20);

  return {
    customer,
    orderHistory: orders,
  };
}

export async function updateCustomer(customerId, payload, organizationId, actor, ipAddress) {
  if (payload.assignedSalesExecutiveId) {
    await verifySalesExecutive(payload.assignedSalesExecutiveId, organizationId);
  }

  const customer = await Customer.findOneAndUpdate(
    { _id: customerId, organizationId },
    payload,
    { new: true, runValidators: true }
  );
  if (!customer) {
    throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
  }

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'CUSTOMER_UPDATED',
    entity: 'CUSTOMER',
    entityId: customer._id,
    details: { updatedFields: Object.keys(payload) },
    ipAddress,
  });

  return customer;
}

export async function archiveCustomer(customerId, organizationId, actor, ipAddress) {
  const customer = await Customer.findOneAndUpdate(
    { _id: customerId, organizationId },
    { isArchived: true },
    { new: true }
  );
  if (!customer) {
    throw new AppError('Customer not found.', 404, 'CUSTOMER_NOT_FOUND');
  }

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'CUSTOMER_ARCHIVED',
    entity: 'CUSTOMER',
    entityId: customer._id,
    details: { customerCode: customer.customerCode },
    ipAddress,
  });

  return customer;
}
