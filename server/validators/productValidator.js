import { z } from 'zod';
import { TSHIRT_SIZES } from '../models/Product.js';
import { objectIdSchema } from '../middleware/validateMiddleware.js';

const optionalHttpsUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => !v || /^https:\/\//i.test(v), 'URL must start with https://')
  .optional()
  .default('');

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().max(80).optional().default('MV Fashion'),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(2000),
  category: z.enum(['classic', 'oversized', 'premium', 'hoodie']).default('classic'),
  fabricWeightGsm: z.coerce.number().int().min(120).max(500).default(180),
  fitType: z.string().trim().max(60).default('Regular Fit'),
  basePrice: z.coerce.number().min(1).max(100000),
  expressFee: z.coerce.number().min(0).max(10000).default(149),
  availableColors: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        hex: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Invalid color hex'),
        templateKey: z.enum(['black', 'white', 'oversized']).default('black'),
      })
    )
    .min(1),
  availableSizes: z.array(z.enum(TSHIRT_SIZES)).min(1).default(TSHIRT_SIZES),
  templateImages: z
    .object({
      black: optionalHttpsUrl,
      white: optionalHttpsUrl,
      oversized: optionalHttpsUrl,
    })
    .optional(),
  thumbnailUrl: optionalHttpsUrl,
  tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
  featured: z.boolean().optional().default(false),
});

export const updateProductSchema = createProductSchema
  .partial()
  .extend({
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one product field is required to update',
  });

export const updateInventorySchema = z.object({
  productId: objectIdSchema,
  color: z.string().trim().min(1).max(60),
  size: z.enum(TSHIRT_SIZES),
  stockCount: z.coerce.number().int().min(0).max(100000),
  lowStockThreshold: z.coerce.number().int().min(0).max(10000).optional(),
});

export const inventoryQuerySchema = z.object({
  productId: objectIdSchema.optional(),
});
