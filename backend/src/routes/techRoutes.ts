import { Router } from 'express';
import {
  createTechLogo,
  deleteTechLogo,
  listTechLogos,
  updateTechLogo,
} from '../controllers/techController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validate.js';
import { techLogoWriteSchema } from '../schemas/index.js';

const router = Router();

router.get('/', listTechLogos);
router.post('/', requireAuth, validateBody(techLogoWriteSchema), createTechLogo);
router.put('/:id', requireAuth, validateBody(techLogoWriteSchema), updateTechLogo);
router.delete('/:id', requireAuth, deleteTechLogo);

export default router;
