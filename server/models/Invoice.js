import mongoose from 'mongoose';
import { PAYMENT_STATUSES, PAYMENT_STATUS_VALUES } from '../utils/constants.js';

const invoiceCustomerSnapshotSchema = new mongoose.Schema(
  {
    businessName: { type: String, required: true, trim: true },
    contactPerson: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    gstin: { type: String, trim: true, uppercase: true, default: '' },
    address: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const invoiceItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    sku: { type: String, required: true, trim: true, uppercase: true },
    productName: { type: String, required: true, trim: true },
    hsnCode: { type: String, trim: true, default: '' },
    unit: { type: String, trim: true, default: 'Carton' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxableAmount: { type: Number, required: true, min: 0 },
    gstPercent: { type: Number, required: true, min: 0, max: 100 },
    cgstAmount: { type: Number, default: 0, min: 0 },
    sgstAmount: { type: Number, default: 0, min: 0 },
    igstAmount: { type: Number, default: 0, min: 0 },
    gstAmount: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      trim: true,
      uppercase: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order reference is required'],
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer reference is required'],
      index: true,
    },
    customerSnapshot: {
      type: invoiceCustomerSnapshotSchema,
      required: true,
    },
    items: {
      type: [invoiceItemSchema],
      required: true,
    },
    subtotal: { type: Number, required: true, min: 0 },
    discountTotal: { type: Number, default: 0, min: 0 },
    taxableTotal: { type: Number, required: true, min: 0 },
    cgstTotal: { type: Number, default: 0, min: 0 },
    sgstTotal: { type: Number, default: 0, min: 0 },
    igstTotal: { type: Number, default: 0, min: 0 },
    gstTotal: { type: Number, required: true, min: 0 },
    grandTotal: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    appliedPaymentIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    balanceDue: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUS_VALUES,
      default: PAYMENT_STATUSES.UNPAID,
      index: true,
    },
    issuedAt: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },
    notes: { type: String, trim: true, default: '' },
    terms: { type: String, trim: true, default: 'Net 30 days from invoice date.' },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    collection: 'invoices',
    timestamps: true,
    versionKey: false,
  }
);

invoiceSchema.index({ organizationId: 1, invoiceNumber: 1 }, { unique: true });
invoiceSchema.index({ organizationId: 1, orderId: 1 }, { unique: true });
invoiceSchema.index({ organizationId: 1, paymentStatus: 1, dueDate: 1 });

const Invoice = mongoose.model('Invoice', invoiceSchema);
export default Invoice;
