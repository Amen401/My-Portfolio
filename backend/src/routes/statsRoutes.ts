import { Router } from 'express';
import { getAdminStats, getPublicStats } from '../controllers/statsController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/public', getPublicStats);
router.get('/', requireAuth, getAdminStats);

export default router;
