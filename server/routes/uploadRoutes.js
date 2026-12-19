import { Router } from 'express';
import {
  deleteDesign,
  listAllDesigns,
  listMyDesigns,
  uploadDesign,
} from '../controllers/uploadController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { uploadImageMiddleware } from '../middleware/uploadMiddleware.js';

const router = Router();

router.post(
  '/',
  requireAuth,
  uploadImageMiddleware.fields([
    { name: 'design', maxCount: 1 },
    { name: 'preview', maxCount: 1 },
  ]),
  uploadDesign
);
router.get('/', requireAuth, listMyDesigns);
router.get('/admin/all', requireAuth, requireRole('admin'), listAllDesigns);
router.delete('/:id', requireAuth, deleteDesign);

export default router;
