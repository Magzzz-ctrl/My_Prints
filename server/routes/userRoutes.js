import { Router } from 'express';
import {
  getAdminStats,
  getMe,
  listCustomers,
  updateProfile,
} from '../controllers/userController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { updateProfileSchema } from '../validators/authValidator.js';

const router = Router();

router.get('/me', requireAuth, getMe);
router.patch('/me', requireAuth, validate(updateProfileSchema), updateProfile);
router.get('/customers', requireAuth, requireRole('admin'), listCustomers);
router.get('/admin/stats', requireAuth, requireRole('admin'), getAdminStats);

export default router;
