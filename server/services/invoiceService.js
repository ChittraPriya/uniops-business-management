import { Customer, Invoice, Organization } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateDocCode } from '../utils/codeGenerator.js';
import { PAYMENT_STATUSES } from '../utils/constants.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { recordAuditLog } from './auditService.js';

function round2(num) {
  return Math.round((Number(num) + Number.EPSILON) * 100) / 100;
}

function formatAddress(addr) {
  if (!addr) return '';
  return [addr.line1, addr.line2, addr.city, addr.state, addr.postalCode, addr.country]
    .filter(Boolean)
    .join(', ');
}

export async function createInvoiceForConfirmedOrder({
  order,
  customer,
  organization,
  actor,
  session = null,
}) {
  const existing = await Invoice.findOne({
    organizationId: order.organizationId,
    orderId: order._id,
  }).session(session || null);
  if (existing) {
    return existing;
  }

  const orgState = (organization?.address?.state || '').trim().toLowerCase();
  const custState = (customer?.address?.state || '').trim().toLowerCase();
  const isInterState = Boolean(orgState && custState && orgState !== custState);

  let cgstTotal = 0;
  let sgstTotal = 0;
  let igstTotal = 0;

  const invoiceItems = order.items.map((item) => {
    const cgstAmount = isInterState ? 0 : round2(item.gstAmount / 2);
    const sgstAmount = isInterState ? 0 : round2(item.gstAmount - cgstAmount);
    const igstAmount = isInterState ? round2(item.gstAmount) : 0;

    cgstTotal += cgstAmount;
    sgstTotal += sgstAmount;
    igstTotal += igstAmount;

    return {
      productId: item.productId,
      sku: item.sku,
      productName: item.productName,
      hsnCode: '',
      unit: item.unit,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      discountAmount: item.discountAmount,
      taxableAmount: item.taxableAmount,
      gstPercent: item.gstPercent,
      cgstAmount,
      sgstAmount,
      igstAmount,
      gstAmount: item.gstAmount,
      lineTotal: item.lineTotal,
    };
  });

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + 30);

  const invoiceNumber = generateDocCode(organization?.invoicePrefix || 'INV', 3);

  const payload = {
    organizationId: order.organizationId,
    invoiceNumber,
    orderId: order._id,
    customerId: customer._id,
    customerSnapshot: {
      businessName: customer.businessName,
      contactPerson: customer.contactPerson || '',
      email: customer.email || '',
      phone: customer.phone || '',
      gstin: customer.gstin || '',
      address: formatAddress(customer.address),
    },
    items: invoiceItems,
    subtotal: order.subtotal,
    discountTotal: order.discountTotal,
    taxableTotal: order.taxableTotal,
    cgstTotal: round2(cgstTotal),
    sgstTotal: round2(sgstTotal),
    igstTotal: round2(igstTotal),
    gstTotal: order.gstTotal,
    grandTotal: order.grandTotal,
    amountPaid: 0,
    balanceDue: order.grandTotal,
    paymentStatus: PAYMENT_STATUSES.UNPAID,
    issuedAt: new Date(),
    dueDate,
    notes: order.notes || '',
    terms: 'Net 30 days from invoice date.',
    createdBy: actor._id,
  };

  const created = await Invoice.create([payload], session ? { session } : {});
  return created[0];
}

export async function listInvoices(query, organizationId) {
  const { page, limit, skip } = parsePagination(query);
  const filter = { organizationId };

  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.customerId) filter.customerId = query.customerId;
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { invoiceNumber: regex },
      { 'customerSnapshot.businessName': regex },
    ];
  }

  const [items, total] = await Promise.all([
    Invoice.find(filter)
      .populate('orderId', 'orderNumber status')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Invoice.countDocuments(filter),
  ]);

  return {
    items,
    meta: buildPaginationMeta({ page, limit, total }),
  };
}

export async function getInvoiceById(invoiceId, organizationId) {
  const invoice = await Invoice.findOne({ _id: invoiceId, organizationId })
    .populate('orderId', 'orderNumber status createdAt confirmedAt')
    .populate('createdBy', 'name email');
  if (!invoice) {
    throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  }
  return invoice;
}

export async function getPrintableInvoice(invoiceId, organizationId) {
  const [invoice, organization] = await Promise.all([
    getInvoiceById(invoiceId, organizationId),
    Organization.findById(organizationId).select('name code gstin email phone address currency'),
  ]);

  return {
    seller: organization,
    invoice,
  };
}

export async function recordInvoicePayment(invoiceId, { amount, notes }, organizationId, actor, ipAddress) {
  const invoice = await Invoice.findOne({ _id: invoiceId, organizationId });
  if (!invoice) {
    throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  }
  if (invoice.paymentStatus === PAYMENT_STATUSES.VOID) {
    throw new AppError('Cannot record payment against a void invoice.', 400, 'INVOICE_VOID');
  }
  if (invoice.paymentStatus === PAYMENT_STATUSES.PAID) {
    throw new AppError('This invoice is already fully paid.', 400, 'INVOICE_ALREADY_PAID');
  }

  const paymentAmount = round2(amount);
  if (paymentAmount > invoice.balanceDue + 0.01) {
    throw new AppError(
      `Payment amount (${paymentAmount}) exceeds remaining balance (${invoice.balanceDue}).`,
      400,
      'PAYMENT_EXCEEDS_BALANCE'
    );
  }

  invoice.amountPaid = round2(invoice.amountPaid + paymentAmount);
  invoice.balanceDue = Math.max(0, round2(invoice.grandTotal - invoice.amountPaid));
  invoice.paymentStatus =
    invoice.balanceDue === 0 ? PAYMENT_STATUSES.PAID : PAYMENT_STATUSES.PARTIALLY_PAID;
  if (notes) {
    invoice.notes = invoice.notes ? `${invoice.notes}\n${notes}` : notes;
  }
  await invoice.save();

  await Customer.updateOne(
    { _id: invoice.customerId, organizationId },
    [
      {
        $set: {
          outstandingBalance: {
            $max: [0, { $subtract: ['$outstandingBalance', paymentAmount] }],
          },
        },
      },
    ]
  );

  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'INVOICE_PAYMENT_RECORDED',
    entity: 'INVOICE',
    entityId: invoice._id,
    details: {
      invoiceNumber: invoice.invoiceNumber,
      paymentAmount,
      paymentStatus: invoice.paymentStatus,
      balanceDue: invoice.balanceDue,
    },
    ipAddress,
  });

  return invoice;
}
