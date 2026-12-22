import { z } from 'zod';

const objectIdString = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Must be a valid 24-character ObjectId');

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'imageUrl must be a valid http or https URL' }
  );

export const createProductSchema = {
  body: z.object({
    sku: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .transform((v) => v.toUpperCase()),
    name: z.string().trim().min(2).max(160),
    brand: z.string().trim().max(100).optional().default(''),
    category: z.string().trim().min(2).max(80),
    description: z.string().trim().max(1000).optional().default(''),
    supplierId: objectIdString.nullable().optional(),
    purchasePrice: z.coerce.number().min(0),
    sellingPrice: z.coerce.number().min(0),
    gstPercent: z.coerce.number().min(0).max(100).default(18),
    stockQuantity: z.coerce.number().int().min(0).optional().default(0),
    minStockLevel: z.coerce.number().int().min(0).optional().default(10),
    unit: z.string().trim().min(1).max(30).optional().default('Carton'),
    unitsPerCarton: z.coerce.number().int().min(1).optional().default(12),
    hsnCode: z.string().trim().max(20).optional().default(''),
    imageUrl: safeUrlSchema.optional().default(''),
  }),
};

export const updateProductSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(160).optional(),
      brand: z.string().trim().max(100).optional(),
      category: z.string().trim().min(2).max(80).optional(),
      description: z.string().trim().max(1000).optional(),
      supplierId: objectIdString.nullable().optional(),
      purchasePrice: z.coerce.number().min(0).optional(),
      sellingPrice: z.coerce.number().min(0).optional(),
      gstPercent: z.coerce.number().min(0).max(100).optional(),
      minStockLevel: z.coerce.number().int().min(0).optional(),
      unit: z.string().trim().min(1).max(30).optional(),
      unitsPerCarton: z.coerce.number().int().min(1).optional(),
      hsnCode: z.string().trim().max(20).optional(),
      imageUrl: safeUrlSchema.optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};
