import { z } from 'zod';
import { SHIPMENT_STATUS_VALUES } from '../utils/constants.js';

const objectIdString = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Must be a valid 24-character ObjectId');

const deliveryPartnerSchema = z.object({
  carrierName: z.string().trim().max(120).optional().default(''),
  driverName: z.string().trim().max(120).optional().default(''),
  driverPhone: z.string().trim().max(25).optional().default(''),
  vehicleNumber: z.string().trim().max(30).optional().default(''),
});

export const createShipmentSchema = {
  body: z.object({
    orderId: objectIdString,
    deliveryPartner: deliveryPartnerSchema.optional().default({}),
    shippingAddress: z.string().trim().max(400).optional().default(''),
    estimatedDeliveryDate: z.string().datetime().optional().or(z.literal('')).default(''),
    notes: z.string().trim().max(500).optional().default(''),
  }),
};

export const updateShipmentStatusSchema = {
  body: z.object({
    status: z.enum(SHIPMENT_STATUS_VALUES),
    note: z.string().trim().max(400).optional().default(''),
  }),
};

export const updateDeliveryPartnerSchema = {
  body: z.object({
    deliveryPartner: deliveryPartnerSchema,
  }),
};
