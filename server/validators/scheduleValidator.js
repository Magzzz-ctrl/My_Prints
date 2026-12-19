import { z } from 'zod';

export const upsertScheduleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  dailyCapacity: z.coerce.number().int().min(1).max(10000),
  notes: z.string().max(300).optional().default(''),
});
