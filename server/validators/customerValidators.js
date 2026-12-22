import { z } from 'zod';

const objectIdString = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Must be a valid 24-character ObjectId');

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

export const createCustomerSchema = {
  body: z.object({
    customerCode: z
      .string()
      .trim()
      .min(2)
      .max(30)
      .transform((v) => v.toUpperCase())
      .optional(),
    businessName: z.string().trim().min(2).max(140),
    contactPerson: z.string().trim().max(120).optional().default(''),
    businessType: z.string().trim().max(80).optional().default('Retailer'),
    email: z.string().trim().email().optional().or(z.literal('')).default(''),
    phone: z.string().trim().min(6).max(25),
    gstin: z.string().trim().max(20).optional().default(''),
    address: addressSchema,
    creditLimit: z.coerce.number().min(0).optional().default(0),
    assignedSalesExecutiveId: objectIdString.nullable().optional(),
    notes: z.string().trim().max(600).optional().default(''),
  }),
};

export const updateCustomerSchema = {
  body: z
    .object({
      businessName: z.string().trim().min(2).max(140).optional(),
      contactPerson: z.string().trim().max(120).optional(),
      businessType: z.string().trim().max(80).optional(),
      email: z.string().trim().email().optional().or(z.literal('')),
      phone: z.string().trim().min(6).max(25).optional(),
      gstin: z.string().trim().max(20).optional(),
      address: addressSchema,
      creditLimit: z.coerce.number().min(0).optional(),
      assignedSalesExecutiveId: objectIdString.nullable().optional(),
      isArchived: z.boolean().optional(),
      notes: z.string().trim().max(600).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};
