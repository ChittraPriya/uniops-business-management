import { z } from 'zod';

const addressSchema = z
  .object({
    line1: z.string().trim().max(200).optional(),
    line2: z.string().trim().max(200).optional(),
    city: z.string().trim().max(100).optional(),
    state: z.string().trim().max(100).optional(),
    postalCode: z.string().trim().max(20).optional(),
    country: z.string().trim().max(80).optional(),
  })
  .optional();

export const createOrganizationSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(140),
    code: z
      .string()
      .trim()
      .min(2)
      .max(24)
      .regex(/^[A-Za-z0-9_-]+$/, 'Code may only contain letters, numbers, hyphens, and underscores')
      .transform((val) => val.toUpperCase()),
    gstin: z.string().trim().max(20).optional().default(''),
    email: z.string().trim().email().optional().or(z.literal('')).default(''),
    phone: z.string().trim().max(25).optional().default(''),
    address: addressSchema,
    currency: z.string().trim().min(3).max(5).optional().default('INR'),
    invoicePrefix: z.string().trim().min(2).max(10).optional().default('INV'),
    orderPrefix: z.string().trim().min(2).max(10).optional().default('SO'),
  }),
};

export const updateOrganizationSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(140).optional(),
      gstin: z.string().trim().max(20).optional(),
      email: z.string().trim().email().optional().or(z.literal('')),
      phone: z.string().trim().max(25).optional(),
      address: addressSchema,
      currency: z.string().trim().min(3).max(5).optional(),
      invoicePrefix: z.string().trim().min(2).max(10).optional(),
      orderPrefix: z.string().trim().min(2).max(10).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};

export const setOrganizationStatusSchema = {
  body: z.object({
    isActive: z.boolean(),
  }),
};
