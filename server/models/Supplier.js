import mongoose from 'mongoose';

const supplierAddressSchema = new mongoose.Schema(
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

const supplierSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    supplierCode: {
      type: String,
      required: [true, 'Supplier code is required'],
      trim: true,
      uppercase: true,
      maxlength: 30,
    },
    companyName: {
      type: String,
      required: [true, 'Supplier company name is required'],
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    contactPerson: {
      type: String,
      trim: true,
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
      required: [true, 'Supplier phone is required'],
      trim: true,
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    address: {
      type: supplierAddressSchema,
      default: () => ({}),
    },
    suppliedCategories: {
      type: [String],
      default: [],
    },
    paymentTerms: {
      type: String,
      trim: true,
      default: 'Net 30',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    collection: 'suppliers',
    timestamps: true,
    versionKey: false,
  }
);

supplierSchema.index({ organizationId: 1, supplierCode: 1 }, { unique: true });
supplierSchema.index({ organizationId: 1, isActive: 1 });
supplierSchema.index({ companyName: 'text', contactPerson: 'text', email: 'text' });

const Supplier = mongoose.model('Supplier', supplierSchema);
export default Supplier;
