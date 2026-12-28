import { Router } from 'express';
import {
  deleteDesign,
  listAllDesigns,
  listMyDesigns,
  uploadDesign,
} from '../controllers/uploadController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { uploadImageMiddleware } from '../middleware/uploadMiddleware.js';
import { validate, validateObjectId } from '../middleware/validateMiddleware.js';
import { uploadDesignBodySchema } from '../validators/uploadValidator.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  requireRole('customer'),
  uploadImageMiddleware.fields([
    { name: 'design', maxCount: 1 },
    { name: 'preview', maxCount: 1 },
  ]),
  validate(uploadDesignBodySchema),
  uploadDesign
);
router.get('/', requireAuth, requireRole('customer'), listMyDesigns);
router.get('/admin/all', requireAuth, requireRole('admin'), listAllDesigns);
router.delete('/:id', requireAuth, requireRole('customer'), validateObjectId('id'), deleteDesign);

export default router;
