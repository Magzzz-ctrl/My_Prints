import { Router } from 'express';
import {
  createOrder,
  getOrderById,
  listAllOrders,
  listMyOrders,
  markOrderUrgent,
  respondToMockup,
  updateOrderStatus,
  uploadMockupVersion,
} from '../controllers/orderController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { uploadImageMiddleware } from '../middleware/uploadMiddleware.js';
import {
  createOrderSchema,
  mockupResponseSchema,
  updateOrderStatusSchema,
  uploadMockupBodySchema,
} from '../validators/orderValidator.js';

const router = Router();

router.post('/', requireAuth, validate(createOrderSchema), createOrder);
router.get('/my', requireAuth, listMyOrders);
router.get('/admin/all', requireAuth, requireRole('admin'), listAllOrders);
router.get('/:id', requireAuth, getOrderById);
router.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin'),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);
router.post(
  '/:id/mockups',
  requireAuth,
  requireRole('admin'),
  uploadImageMiddleware.single('mockup'),
  validate(uploadMockupBodySchema),
  uploadMockupVersion
);
router.patch(
  '/:id/mockups/:versionId/respond',
  requireAuth,
  validate(mockupResponseSchema),
  respondToMockup
);
router.post('/:id/urgent', requireAuth, markOrderUrgent);

export default router;
