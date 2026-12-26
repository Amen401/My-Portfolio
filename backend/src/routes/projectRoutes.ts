import { Router } from 'express';
import {
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  updateProject,
} from '../controllers/projectController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validate.js';
import { projectWriteSchema } from '../schemas/index.js';

const router = Router();

router.get('/', listProjects);
router.get('/:id', getProjectById);
router.post('/', requireAuth, validateBody(projectWriteSchema), createProject);
router.put('/:id', requireAuth, validateBody(projectWriteSchema), updateProject);
router.delete('/:id', requireAuth, deleteProject);

export default router;
