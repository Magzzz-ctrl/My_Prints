import { Router } from 'express';
import {
  createRazorpayOrderHandler,
  getPaymentConfig,
  listAllPayments,
  listMyPayments,
  updatePaymentStatus,
  verifyRazorpayPaymentHandler,
} from '../controllers/paymentController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  createRazorpayOrderSchema,
  updatePaymentStatusSchema,
  verifyRazorpayPaymentSchema,
} from '../validators/paymentValidator.js';

const router = Router();

router.get('/config', getPaymentConfig);
router.get('/my', requireAuth, listMyPayments);
router.get('/admin/all', requireAuth, requireRole('admin'), listAllPayments);
router.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin'),
  validate(updatePaymentStatusSchema),
  updatePaymentStatus
);
router.post(
  '/razorpay/create-order',
  requireAuth,
  validate(createRazorpayOrderSchema),
  createRazorpayOrderHandler
);
router.post(
  '/razorpay/verify',
  requireAuth,
  validate(verifyRazorpayPaymentSchema),
  verifyRazorpayPaymentHandler
);

export default router;
