import { Router } from 'express';
import { getChatHistory, sendChatMessage } from '../controllers/chatbotController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { chatMessageInputSchema } from '../validators/chatbotValidator.js';

const router = Router();

router.get('/history', optionalAuth, getChatHistory);
router.post('/message', optionalAuth, validate(chatMessageInputSchema), sendChatMessage);

export default router;
