import { Router } from 'express';
import {
  getScheduleEstimate,
  listSchedules,
  upsertSchedule,
} from '../controllers/scheduleController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { scheduleEstimateQuerySchema, upsertScheduleSchema } from '../validators/scheduleValidator.js';

const router = Router();

router.get('/estimate', validate(scheduleEstimateQuerySchema, 'query'), getScheduleEstimate);
router.get('/', requireAuth, requireRole('admin'), listSchedules);
router.put('/', requireAuth, requireRole('admin'), validate(upsertScheduleSchema), upsertSchedule);

export default router;
