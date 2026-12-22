import { z } from 'zod';

const objectIdString = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Must be a valid 24-character ObjectId');

export const stockInSchema = {
  body: z.object({
    productId: objectIdString,
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
    supplierId: objectIdString.nullable().optional(),
    reason: z.string().trim().max(400).optional().default('Supplier replenishment'),
  }),
};

export const stockOutSchema = {
  body: z.object({
    productId: objectIdString,
    quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
    reason: z.string().trim().min(2, 'Provide a reason for stock out').max(400),
  }),
};

export const stockAdjustSchema = {
  body: z
    .object({
      productId: objectIdString,
      newQuantity: z.coerce.number().int().min(0, 'Stock quantity cannot be negative').optional(),
      delta: z.coerce.number().int().refine((v) => v !== 0, 'Adjustment delta cannot be 0').optional(),
      reason: z.string().trim().min(2, 'Provide a reason for stock adjustment').max(400),
    })
    .refine(
      (data) => (data.newQuantity !== undefined) !== (data.delta !== undefined),
      { message: 'Provide either newQuantity or delta (not both)' }
    ),
};
