import { Router } from 'express';
import {
  getAdminProfile,
  getPublicProfile,
  updateConnections,
  updateCredentials,
  updateIdentity,
  updateNarratives,
} from '../controllers/profileController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validate.js';
import {
  profileConnectionsSchema,
  profileCredentialsSchema,
  profileIdentitySchema,
  profileNarrativesSchema,
} from '../schemas/index.js';

const router = Router();

router.get('/', getPublicProfile);
router.get('/admin', requireAuth, getAdminProfile);
router.put('/identity', requireAuth, validateBody(profileIdentitySchema), updateIdentity);
router.put('/narratives', requireAuth, validateBody(profileNarrativesSchema), updateNarratives);
router.put('/connections', requireAuth, validateBody(profileConnectionsSchema), updateConnections);
router.put('/credentials', requireAuth, validateBody(profileCredentialsSchema), updateCredentials);

export default router;
