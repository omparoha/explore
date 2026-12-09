import { Router } from 'express';
import {
  createTrip,
  deleteTrip,
  getTripById,
  listTrips,
  updateTrip,
} from '../controllers/tripController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { tripCreateSchema, tripUpdateSchema } from '../utils/schemas.js';

const router = Router();

router.use(protect);

router.route('/').get(listTrips).post(validate(tripCreateSchema), createTrip);
router
  .route('/:id')
  .get(getTripById)
  .put(validate(tripUpdateSchema), updateTrip)
  .delete(deleteTrip);

export default router;
