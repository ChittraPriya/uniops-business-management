import mongoose from 'mongoose';

const customerAddressSchema = new mongoose.Schema(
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

const customerSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    customerCode: {
      type: String,
      trim: true,
      uppercase: true,
      required: [true, 'Customer code is required'],
      maxlength: 30,
    },
    businessName: {
      type: String,
      required: [true, 'Customer business name is required'],
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    contactPerson: {
      type: String,
      trim: true,
      default: '',
    },
    businessType: {
      type: String,
      trim: true,
      default: 'Retailer',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      required: [true, 'Customer phone is required'],
      trim: true,
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    address: {
      type: customerAddressSchema,
      default: () => ({}),
    },
    creditLimit: {
      type: Number,
      default: 0,
      min: [0, 'Credit limit cannot be negative'],
    },
    outstandingBalance: {
      type: Number,
      default: 0,
      min: [0, 'Outstanding balance cannot be negative'],
    },
    appliedPaymentIds: { type: [mongoose.Schema.Types.ObjectId], default: [] },
    assignedSalesExecutiveId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    collection: 'customers',
    timestamps: true,
    versionKey: false,
  }
);

customerSchema.index({ organizationId: 1, customerCode: 1 }, { unique: true });
customerSchema.index({ organizationId: 1, isArchived: 1, createdAt: -1 });
customerSchema.index({
  businessName: 'text',
  contactPerson: 'text',
  email: 'text',
  phone: 'text',
});

const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
