import { Router } from 'express';
import {
  clearConversation,
  getConversation,
  listConversations,
  sendMessage,
} from '../controllers/chatController.js';
import { optionalAuth, protect } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { chatMessageSchema } from '../utils/schemas.js';

const router = Router();

router.post('/', aiLimiter, optionalAuth, validate(chatMessageSchema), sendMessage);
router.get('/', protect, listConversations);
router.get('/:conversationId', protect, getConversation);
router.delete('/:conversationId', protect, clearConversation);

export default router;
