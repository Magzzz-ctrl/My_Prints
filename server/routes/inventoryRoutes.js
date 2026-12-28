import { Router } from 'express';
import { listInventory, updateInventory } from '../controllers/inventoryController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { inventoryQuerySchema, updateInventorySchema } from '../validators/productValidator.js';

const router = Router();

router.get('/', validate(inventoryQuerySchema, 'query'), listInventory);
router.put('/', requireAuth, requireRole('admin'), validate(updateInventorySchema), updateInventory);

export default router;
