import { Router } from 'express';
import {
  createProduct,
  getProductBySlug,
  listProducts,
  updateProduct,
} from '../controllers/productController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { createProductSchema } from '../validators/productValidator.js';

const router = Router();

router.get('/', listProducts);
router.get('/:slug', getProductBySlug);
router.post('/', requireAuth, requireRole('admin'), validate(createProductSchema), createProduct);
router.patch('/:id', requireAuth, requireRole('admin'), updateProduct);

export default router;
