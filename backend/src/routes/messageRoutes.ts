import { Router } from 'express';
import {
  createMessage,
  deleteMessage,
  listMessages,
  markMessageRead,
  replyToMessage,
  toggleMessageIgnore,
} from '../controllers/messageController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { contactLimiter } from '../middlewares/rateLimiters.js';
import { validateBody } from '../middlewares/validate.js';
import { createMessageSchema, replyMessageSchema } from '../schemas/index.js';

const router = Router();

router.post('/', contactLimiter, validateBody(createMessageSchema), createMessage);
router.get('/', requireAuth, listMessages);
router.put('/:id/read', requireAuth, markMessageRead);
router.put('/:id/ignore', requireAuth, toggleMessageIgnore);
router.post('/:id/reply', requireAuth, validateBody(replyMessageSchema), replyToMessage);
router.delete('/:id', requireAuth, deleteMessage);

export default router;
