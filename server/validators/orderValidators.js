import { z } from 'zod';
import { ORDER_STATUS_VALUES } from '../utils/constants.js';

const objectIdString = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Must be a valid 24-character ObjectId');

const orderItemInputSchema = z.object({
  productId: objectIdString,
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  discountPercent: z.coerce.number().min(0).max(100).optional().default(0),
});

export const createOrderSchema = {
  body: z.object({
    customerId: objectIdString,
    items: z
      .array(orderItemInputSchema)
      .min(1, 'Order must contain at least one product item')
      .max(100, 'Order cannot exceed 100 line items'),
    notes: z.string().trim().max(800).optional().default(''),
    expectedDeliveryDate: z.string().datetime().optional().or(z.literal('')).default(''),
    asDraft: z.boolean().optional().default(false),
  }),
};

export const updateOrderStatusSchema = {
  body: z.object({
    status: z.enum(ORDER_STATUS_VALUES),
    cancellationReason: z.string().trim().max(400).optional().default(''),
  }),
};
