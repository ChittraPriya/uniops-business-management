import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invoice',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    idempotencyKey: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    notes: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['PROCESSING', 'COMPLETED'], default: 'PROCESSING' },
    claimId: { type: String, required: true },
    claimExpiresAt: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { collection: 'payments', timestamps: true, versionKey: false }
);

paymentSchema.index(
  { organizationId: 1, invoiceId: 1, idempotencyKey: 1 },
  { unique: true }
);

const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
