import mongoose from 'mongoose';
import {
  INVENTORY_REF_TYPES,
  INVENTORY_TX_TYPE_VALUES,
} from '../utils/constants.js';

const inventoryTransactionSchema = new mongoose.Schema(
  {
    organizationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'organizationId is required'],
      index: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'productId is required'],
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      default: null,
    },
    type: {
      type: String,
      enum: INVENTORY_TX_TYPE_VALUES,
      required: [true, 'Transaction type is required'],
      index: true,
    },
    quantityChange: {
      type: Number,
      required: [true, 'quantityChange is required'],
      validate: {
        validator(val) {
          return Number.isFinite(val) && val !== 0;
        },
        message: 'quantityChange must be a non-zero number',
      },
    },
    previousStock: {
      type: Number,
      required: true,
      min: [0, 'previousStock cannot be negative'],
    },
    newStock: {
      type: Number,
      required: true,
      min: [0, 'newStock cannot be negative'],
    },
    referenceType: {
      type: String,
      enum: INVENTORY_REF_TYPES,
      default: 'MANUAL',
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
      maxlength: 400,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'performedBy is required'],
      index: true,
    },
  },
  {
    collection: 'inventorytransactions',
    timestamps: true,
    versionKey: false,
  }
);

inventoryTransactionSchema.index({ organizationId: 1, productId: 1, createdAt: -1 });
inventoryTransactionSchema.index({ organizationId: 1, type: 1, createdAt: -1 });

const InventoryTransaction = mongoose.model(
  'InventoryTransaction',
  inventoryTransactionSchema
);
export default InventoryTransaction;
