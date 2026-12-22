import { z } from 'zod';
import { ROLE_VALUES } from '../utils/constants.js';
import { passwordSchema } from './authValidators.js';

const objectIdString = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Must be a valid 24-character ObjectId');

export const createUserSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().toLowerCase(),
    password: passwordSchema,
    phone: z.string().trim().max(25).optional().default(''),
    role: z.enum(ROLE_VALUES),
    organizationId: objectIdString.optional(),
  }),
};

export const updateUserSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      phone: z.string().trim().max(25).optional(),
      password: passwordSchema.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};

export const assignRoleSchema = {
  body: z.object({
    role: z.enum(ROLE_VALUES),
  }),
};

export const setUserStatusSchema = {
  body: z.object({
    isActive: z.boolean(),
  }),
};
