import { z } from 'zod';

export const broadcastNotificationSchema = z.object({
  recipientId: z.string().trim().optional().default(''),
  title: z.string().trim().min(2, 'Title is required').max(140),
  message: z.string().trim().min(2, 'Message is required').max(500),
  type: z
    .enum(['ORDER_UPDATE', 'MOCKUP_READY', 'URGENT', 'LOW_STOCK', 'SYSTEM'])
    .optional()
    .default('SYSTEM'),
  link: z.string().trim().max(200).optional().default('/dashboard'),
});
