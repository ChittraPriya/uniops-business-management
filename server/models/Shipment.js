import mongoose from 'mongoose';
import { SHIPMENT_STATUSES, SHIPMENT_STATUS_VALUES } from '../utils/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: SHIPMENT_STATUS_VALUES,
      required: true,
    },
    note: { type: String, trim: true, default: '' },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    trackingNumber: {
      type: String,
      required: [true, 'Tracking number is required'],
      trim: true,
      uppercase: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: [true, 'Order reference is required'],
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer reference is required'],
      index: true,
    },
    deliveryPartner: {
      carrierName: { type: String, trim: true, default: '' },
      driverName: { type: String, trim: true, default: '' },
      driverPhone: { type: String, trim: true, default: '' },
      vehicleNumber: { type: String, trim: true, uppercase: true, default: '' },
    },
    shippingAddress: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: SHIPMENT_STATUS_VALUES,
      default: SHIPMENT_STATUSES.PENDING,
      index: true,
    },
    estimatedDeliveryDate: { type: Date, default: null },
    dispatchedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    notes: { type: String, trim: true, default: '' },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    collection: 'shipments',
    timestamps: true,
    versionKey: false,
  }
);

shipmentSchema.index({ organizationId: 1, trackingNumber: 1 }, { unique: true });
shipmentSchema.index({ organizationId: 1, status: 1, createdAt: -1 });

const Shipment = mongoose.model('Shipment', shipmentSchema);
export default Shipment;
