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

export const createSupplierSchema = {
  body: z.object({
    supplierCode: z
      .string()
      .trim()
      .min(2)
      .max(30)
      .transform((v) => v.toUpperCase())
      .optional(),
    companyName: z.string().trim().min(2).max(140),
    contactPerson: z.string().trim().max(120).optional().default(''),
    email: z.string().trim().email().optional().or(z.literal('')).default(''),
    phone: z.string().trim().min(6).max(25),
    gstin: z.string().trim().max(20).optional().default(''),
    address: addressSchema,
    suppliedCategories: z.array(z.string().trim().min(1).max(60)).optional().default([]),
    paymentTerms: z.string().trim().max(60).optional().default('Net 30'),
    notes: z.string().trim().max(600).optional().default(''),
  }),
};

export const updateSupplierSchema = {
  body: z
    .object({
      companyName: z.string().trim().min(2).max(140).optional(),
      contactPerson: z.string().trim().max(120).optional(),
      email: z.string().trim().email().optional().or(z.literal('')),
      phone: z.string().trim().min(6).max(25).optional(),
      gstin: z.string().trim().max(20).optional(),
      address: addressSchema,
      suppliedCategories: z.array(z.string().trim().min(1).max(60)).optional(),
      paymentTerms: z.string().trim().max(60).optional(),
      isActive: z.boolean().optional(),
      notes: z.string().trim().max(600).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};
