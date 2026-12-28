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
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { uploadImageMiddleware } from '../middleware/uploadMiddleware.js';
import {
  adminOrderListQuerySchema,
  createOrderSchema,
  mockupResponseSchema,
  updateOrderStatusSchema,
  uploadMockupBodySchema,
} from '../validators/orderValidator.js';

const router = Router();

router.post('/', requireAuth, requireRole('customer'), validate(createOrderSchema), createOrder);
router.get('/my', requireAuth, requireRole('customer'), listMyOrders);
router.get(
  '/admin/all',
  requireAuth,
  requireRole('admin'),
  validate(adminOrderListQuerySchema, 'query'),
  listAllOrders
);
router.get('/:id', requireAuth, validateObjectId('id'), getOrderById);
router.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin'),
  validateObjectId('id'),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);
router.post(
  '/:id/mockups',
  requireAuth,
  requireRole('admin'),
  validateObjectId('id'),
  uploadImageMiddleware.single('mockup'),
  validate(uploadMockupBodySchema),
  uploadMockupVersion
);
router.patch(
  '/:id/mockups/:versionId/respond',
  requireAuth,
  requireRole('customer'),
  validateObjectId('id', 'versionId'),
  validate(mockupResponseSchema),
  respondToMockup
);
router.post(
  '/:id/urgent',
  requireAuth,
  requireRole('customer'),
  validateObjectId('id'),
  markOrderUrgent
);

export default router;
