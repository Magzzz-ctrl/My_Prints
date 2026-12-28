import { z } from 'zod';
import { objectIdSchema } from '../middleware/validateMiddleware.js';

export const createRazorpayOrderSchema = z.object({
  orderId: objectIdSchema,
});

export const verifyRazorpayPaymentSchema = z.object({
  orderId: objectIdSchema,
  razorpayOrderId: z.string().trim().min(5).max(120),
  razorpayPaymentId: z.string().trim().min(5).max(120),
  razorpaySignature: z.string().trim().min(10).max(256),
});

export const updatePaymentStatusSchema = z.object({
  status: z.enum(['pending', 'paid', 'failed', 'refunded']),
});

export const confirmDemoPaymentSchema = z.object({
  orderId: objectIdSchema,
  demoOrderId: z
    .string()
    .trim()
    .regex(/^order_demo_[a-f0-9]{16}$/, 'Invalid demo order ID'),
  channel: z.enum(['UPI', 'CARD', 'NETBANKING']).optional().default('UPI'),
  outcome: z.enum(['success', 'failed']).optional().default('success'),
});
