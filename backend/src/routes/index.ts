import { Router } from 'express';
import { checkDatabaseHealth } from '../config/db.js';
import authRoutes from './authRoutes.js';
import profileRoutes from './profileRoutes.js';
import projectRoutes from './projectRoutes.js';
import techRoutes from './techRoutes.js';
import messageRoutes from './messageRoutes.js';
import statsRoutes from './statsRoutes.js';

const router = Router();

router.get('/health', async (_req, res) => {
  try {
    await checkDatabaseHealth();
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'unavailable' });
  }
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/projects', projectRoutes);
router.use('/tech-logos', techRoutes);
router.use('/messages', messageRoutes);
router.use('/stats', statsRoutes);

export default router;
