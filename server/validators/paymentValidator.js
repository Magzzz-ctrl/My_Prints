import { z } from 'zod';

export const createRazorpayOrderSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
});

export const verifyRazorpayPaymentSchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export const updatePaymentStatusSchema = z.object({
  status: z.enum(['pending', 'paid', 'failed', 'refunded']),
});
