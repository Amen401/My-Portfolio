import { Router } from 'express';
import { login } from '../controllers/authController.js';
import { loginLimiter } from '../middlewares/rateLimiters.js';
import { validateBody } from '../middlewares/validate.js';
import { loginSchema } from '../schemas/index.js';

const router = Router();
router.post('/login', loginLimiter, validateBody(loginSchema), login);

export default router;
