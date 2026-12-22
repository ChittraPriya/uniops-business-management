import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, default: '' },
    line2: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    postalCode: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: 'India' },
  },
  { _id: false }
);

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Organization name is required'],
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    code: {
      type: String,
      required: [true, 'Organization code is required'],
      trim: true,
      uppercase: true,
      minlength: 2,
      maxlength: 24,
      match: [/^[A-Z0-9_-]+$/, 'Code may only contain uppercase letters, numbers, hyphens, and underscores'],
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    address: {
      type: addressSchema,
      default: () => ({}),
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'INR',
    },
    invoicePrefix: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'INV',
      maxlength: 10,
    },
    orderPrefix: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'SO',
      maxlength: 10,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    collection: 'organizations',
    timestamps: true,
    versionKey: false,
  }
);

organizationSchema.index({ code: 1 }, { unique: true });
organizationSchema.index({ name: 'text' });

const Organization = mongoose.model('Organization', organizationSchema);
export default Organization;
