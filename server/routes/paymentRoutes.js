import { Router } from 'express';
import {
  confirmDemoPaymentHandler,
  createDemoOrderHandler,
  createRazorpayOrderHandler,
  getPaymentConfig,
  listAllPayments,
  listMyPayments,
  updatePaymentStatus,
  verifyRazorpayPaymentHandler,
} from '../controllers/paymentController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import {
  confirmDemoPaymentSchema,
  createRazorpayOrderSchema,
  updatePaymentStatusSchema,
  verifyRazorpayPaymentSchema,
} from '../validators/paymentValidator.js';

const router = Router();

router.get('/config', getPaymentConfig);
router.get('/my', requireAuth, requireRole('customer'), listMyPayments);
router.get('/admin/all', requireAuth, requireRole('admin'), listAllPayments);
router.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin'),
  validateObjectId('id'),
  validate(updatePaymentStatusSchema),
  updatePaymentStatus
);
router.post(
  '/razorpay/create-order',
  requireAuth,
  requireRole('customer'),
  validate(createRazorpayOrderSchema),
  createRazorpayOrderHandler
);
router.post(
  '/razorpay/verify',
  requireAuth,
  requireRole('customer'),
  validate(verifyRazorpayPaymentSchema),
  verifyRazorpayPaymentHandler
);
router.post(
  '/demo/create-order',
  requireAuth,
  requireRole('customer'),
  validate(createRazorpayOrderSchema),
  createDemoOrderHandler
);
router.post(
  '/demo/confirm',
  requireAuth,
  requireRole('customer'),
  validate(confirmDemoPaymentSchema),
  confirmDemoPaymentHandler
);

export default router;
