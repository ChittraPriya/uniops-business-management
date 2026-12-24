import { z } from 'zod';

export const recordPaymentSchema = {
  body: z.object({
    amount: z.coerce.number().positive('Payment amount must be greater than 0'),
    idempotencyKey: z.string().trim().min(8).max(128),
    notes: z.string().trim().max(400).optional().default(''),
  }),
};
