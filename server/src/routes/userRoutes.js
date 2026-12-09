import { Router } from 'express';
import {
  getProfile,
  getSavedDestinations,
  removeSavedDestination,
  saveDestination,
  updateProfile,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { saveDestinationSchema, updateProfileSchema } from '../utils/schemas.js';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', validate(updateProfileSchema), updateProfile);
router.get('/saved-destinations', getSavedDestinations);
router.post('/saved-destinations', validate(saveDestinationSchema), saveDestination);
router.delete('/saved-destinations/:id', removeSavedDestination);

export default router;
