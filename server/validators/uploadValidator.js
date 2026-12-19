import { z } from 'zod';

export const uploadDesignBodySchema = z.object({
  shirtTemplate: z.enum(['black', 'white', 'oversized']).optional().default('black'),
  side: z.enum(['front', 'back']).optional().default('front'),
  colorHex: z
    .string()
    .trim()
    .regex(/^#?[0-9a-fA-F]{6}$/, 'Invalid color hex')
    .optional()
    .or(z.literal(''))
    .default(''),
  x: z.coerce.number().min(-300).max(300).optional().default(0),
  y: z.coerce.number().min(-300).max(300).optional().default(0),
  scale: z.coerce.number().min(0.1).max(3).optional().default(1),
  rotation: z.coerce.number().min(-180).max(180).optional().default(0),
});
