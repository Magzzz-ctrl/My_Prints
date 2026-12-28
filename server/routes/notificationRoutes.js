import { Router } from 'express';
import {
  createBroadcastNotification,
  listMyNotifications,
  markAllRead,
  markNotificationRead,
} from '../controllers/notificationController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { broadcastNotificationSchema } from '../validators/notificationValidator.js';

const router = Router();

router.get('/', requireAuth, listMyNotifications);
router.patch('/read-all', requireAuth, markAllRead);
router.patch('/:id/read', requireAuth, validateObjectId('id'), markNotificationRead);
router.post(
  '/broadcast',
  requireAuth,
  requireRole('admin'),
  validate(broadcastNotificationSchema),
  createBroadcastNotification
);

export default router;
