import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../models/User.js';

export const chatMessageInputSchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(1500),
  sessionId: z.string().trim().min(4).max(120),
  language: z.enum(SUPPORTED_LANGUAGES).optional(),
  currentPath: z.string().trim().max(200).optional().default('/'),
});

export const chatHistoryQuerySchema = z.object({
  sessionId: z.string().trim().min(4).max(120).optional(),
});
