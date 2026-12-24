import { Customer, Invoice, Organization, Payment } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { generateDocCode } from '../utils/codeGenerator.js';
import { PAYMENT_STATUSES } from '../utils/constants.js';
import { buildPaginationMeta, escapeRegex, parsePagination } from '../utils/pagination.js';
import { runWithOptionalTransaction } from '../utils/transactionHelper.js';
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

export async function recordInvoicePayment(
  invoiceId,
  { amount, notes, idempotencyKey },
  organizationId,
  actor,
  ipAddress
) {
  const invoice = await Invoice.findOne({ _id: invoiceId, organizationId });
  if (!invoice) throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  if (invoice.paymentStatus === PAYMENT_STATUSES.VOID) {
    throw new AppError('Cannot record payment against a void invoice.', 400, 'INVOICE_VOID');
  }
  if (invoice.paymentStatus === PAYMENT_STATUSES.PAID) {
    throw new AppError('This invoice is already fully paid.', 400, 'INVOICE_ALREADY_PAID');
  }

  const paymentAmount = round2(amount);
  const claimId = `${actor._id}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
  const now = new Date();
  const claimExpiresAt = new Date(now.getTime() + 120000);
  let payment = await Payment.findOne({ organizationId, invoiceId, idempotencyKey });

  if (payment) {
    if (payment.amount !== paymentAmount || payment.customerId.toString() !== invoice.customerId.toString()) {
      throw new AppError('Idempotency key was already used for a different payment.', 409, 'PAYMENT_KEY_REUSED');
    }
    if (payment.status === 'COMPLETED') {
      throw new AppError('This payment request was already processed.', 409, 'DUPLICATE_PAYMENT');
    }
    payment = await Payment.findOneAndUpdate(
      { _id: payment._id, organizationId, status: 'PROCESSING', claimExpiresAt: { $lte: now } },
      { $set: { claimId, claimExpiresAt } },
      { new: true }
    );
    if (!payment) {
      throw new AppError('This payment request is already being processed.', 409, 'PAYMENT_IN_PROGRESS');
    }
  } else {
    try {
      [payment] = await Payment.create([{
        organizationId,
        invoiceId,
        customerId: invoice.customerId,
        idempotencyKey,
        amount: paymentAmount,
        notes: notes || '',
        status: 'PROCESSING',
        claimId,
        claimExpiresAt,
        createdBy: actor._id,
      }]);
    } catch (err) {
      if (err?.code === 11000) {
        throw new AppError('This payment request already exists.', 409, 'DUPLICATE_PAYMENT');
      }
      throw err;
    }
  }

  let updatedInvoice;
  try {
    updatedInvoice = await runWithOptionalTransaction(async (session) => {
      const options = session ? { session } : {};
      const update = await Invoice.updateOne(
        {
          _id: invoiceId,
          organizationId,
          paymentStatus: { $ne: PAYMENT_STATUSES.VOID },
          balanceDue: { $gte: paymentAmount },
          appliedPaymentIds: { $ne: payment._id },
        },
        [{
          $set: {
            amountPaid: { $add: ['$amountPaid', { $literal: paymentAmount }] },
            balanceDue: { $subtract: ['$balanceDue', { $literal: paymentAmount }] },
            paymentStatus: {
              $cond: [
                { $lte: [{ $subtract: ['$balanceDue', { $literal: paymentAmount }] }, 0] },
                PAYMENT_STATUSES.PAID,
                PAYMENT_STATUSES.PARTIALLY_PAID,
              ],
            },
            appliedPaymentIds: {
              $setUnion: [{ $ifNull: ['$appliedPaymentIds', []] }, [{ $literal: payment._id }]],
            },
            ...(notes ? { notes: { $concat: [{ $ifNull: ['$notes', ''] }, { $literal: invoice.notes ? `\n${notes}` : notes }] } } : {}),
          },
        }],
        options
      );
      let currentInvoice = await Invoice.findOne({ _id: invoiceId, organizationId }).session(session || null);
      const alreadyApplied = currentInvoice?.appliedPaymentIds?.some((id) => id.toString() === payment._id.toString());
      if (!alreadyApplied && update.modifiedCount === 0) {
        if (!currentInvoice) throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
        if (currentInvoice.paymentStatus === PAYMENT_STATUSES.VOID) {
          throw new AppError('Cannot record payment against a void invoice.', 400, 'INVOICE_VOID');
        }
        throw new AppError(
          `Payment amount (${paymentAmount}) exceeds remaining balance (${currentInvoice.balanceDue}).`,
          400,
          'PAYMENT_EXCEEDS_BALANCE'
        );
      }

      await Customer.updateOne(
        { _id: invoice.customerId, organizationId, appliedPaymentIds: { $ne: payment._id } },
        [{
          $set: {
            outstandingBalance: { $max: [0, { $subtract: ['$outstandingBalance', { $literal: paymentAmount }] }] },
            appliedPaymentIds: {
              $setUnion: [{ $ifNull: ['$appliedPaymentIds', []] }, [{ $literal: payment._id }]],
            },
          },
        }],
        options
      );
      const customer = await Customer.findOne({ _id: invoice.customerId, organizationId })
        .select('_id appliedPaymentIds').session(session || null);
      if (!customer) throw new AppError('Customer record missing for this invoice.', 404, 'CUSTOMER_NOT_FOUND');
      if (!customer.appliedPaymentIds?.some((id) => id.toString() === payment._id.toString())) {
        throw new AppError('Could not reconcile customer payment balance.', 500, 'PAYMENT_RECONCILIATION_FAILED');
      }

      await Payment.updateOne(
        { _id: payment._id, organizationId, claimId },
        { $set: { status: 'COMPLETED' }, $unset: { claimId: '', claimExpiresAt: '' } },
        options
      );
      currentInvoice = await Invoice.findOne({ _id: invoiceId, organizationId }).session(session || null);
      return currentInvoice;
    });
  } catch (err) {
    await Payment.updateOne(
      { _id: payment._id, organizationId, claimId, status: 'PROCESSING' },
      { $set: { claimExpiresAt: new Date() } }
    );
    throw err;
  }

  if (!updatedInvoice) throw new AppError('Payment could not be reconciled.', 500, 'PAYMENT_RECONCILIATION_FAILED');
  await recordAuditLog({
    organizationId,
    userId: actor._id,
    action: 'INVOICE_PAYMENT_RECORDED',
    entity: 'INVOICE',
    entityId: updatedInvoice._id,
    details: {
      invoiceNumber: updatedInvoice.invoiceNumber,
      paymentAmount,
      paymentStatus: updatedInvoice.paymentStatus,
      balanceDue: updatedInvoice.balanceDue,
    },
    ipAddress,
  });
  return updatedInvoice;
}
