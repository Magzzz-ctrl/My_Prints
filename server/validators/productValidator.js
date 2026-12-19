import { z } from 'zod';
import { TSHIRT_SIZES } from '../models/Product.js';

export const createProductSchema = z.object({
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().max(80).optional().default('MV Fashion'),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(2000),
  category: z.enum(['classic', 'oversized', 'premium', 'hoodie']).default('classic'),
  fabricWeightGsm: z.coerce.number().int().min(120).max(500).default(180),
  fitType: z.string().trim().default('Regular Fit'),
  basePrice: z.coerce.number().min(1),
  expressFee: z.coerce.number().min(0).default(149),
  availableColors: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        hex: z.string().trim().min(4),
        templateKey: z.enum(['black', 'white', 'oversized']).default('black'),
      })
    )
    .min(1),
  availableSizes: z.array(z.enum(TSHIRT_SIZES)).min(1).default(TSHIRT_SIZES),
  templateImages: z
    .object({
      black: z.string().optional().default(''),
      white: z.string().optional().default(''),
      oversized: z.string().optional().default(''),
    })
    .optional(),
  thumbnailUrl: z.string().optional().default(''),
  tags: z.array(z.string()).optional().default([]),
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
  productId: z.string().min(1),
  color: z.string().trim().min(1),
  size: z.enum(TSHIRT_SIZES),
  stockCount: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
});
