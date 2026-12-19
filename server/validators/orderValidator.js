import { z } from 'zod';
import { ORDER_STATUSES } from '../models/Order.js';
import { TSHIRT_SIZES } from '../models/Product.js';

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, 'Product ID is required'),
        color: z.string().trim().min(1),
        colorHex: z.string().trim().optional().default('#09090b'),
        size: z.enum(TSHIRT_SIZES),
        quantity: z.coerce.number().int().min(1).max(500),
        printSide: z.enum(['front', 'back', 'both']).optional().default('front'),
        designUploadId: z.string().nullable().optional(),
        customImageUrl: z.string().optional().default(''),
        overlayPreviewUrl: z.string().optional().default(''),
        placementConfig: z
          .object({
            shirtTemplate: z.enum(['black', 'white', 'oversized']).default('black'),
            x: z.coerce.number().default(0),
            y: z.coerce.number().default(0),
            scale: z.coerce.number().min(0.1).max(3).default(1),
            rotation: z.coerce.number().min(-180).max(180).default(0),
          })
          .optional(),
        backDesignUploadId: z.string().nullable().optional(),
        backImageUrl: z.string().optional().default(''),
        backOverlayPreviewUrl: z.string().optional().default(''),
        backPlacementConfig: z
          .object({
            shirtTemplate: z.enum(['black', 'white', 'oversized']).default('black'),
            x: z.coerce.number().default(0),
            y: z.coerce.number().default(0),
            scale: z.coerce.number().min(0.1).max(3).default(1),
            rotation: z.coerce.number().min(-180).max(180).default(0),
          })
          .optional(),
        printInstructions: z.string().max(1000).optional().default(''),
      })
    )
    .min(1, 'At least one item is required'),
  deliveryOption: z.enum(['Standard', 'Express']).default('Standard'),
  paymentMethod: z.enum(['RAZORPAY', 'COD']).default('COD'),
  isUrgent: z.boolean().optional().default(false),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(7).max(20),
    line1: z.string().trim().min(3).max(200),
    line2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2).max(80),
    state: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().min(4).max(20),
    country: z.string().trim().optional().default('India'),
  }),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().max(500).optional().default(''),
});

export const mockupResponseSchema = z.object({
  decision: z.enum(['approved', 'rejected', 'changes_requested']),
  feedback: z.string().max(1000).optional().default(''),
});

export const uploadMockupBodySchema = z.object({
  notes: z.string().trim().max(500).optional().default(''),
});
