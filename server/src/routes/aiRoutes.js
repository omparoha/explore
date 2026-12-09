import { Router } from 'express';
import { createItinerary, getFoodGuide } from '../controllers/aiController.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { itineraryRequestSchema } from '../utils/schemas.js';

const router = Router();

router.post('/itinerary', aiLimiter, validate(itineraryRequestSchema), createItinerary);
router.get('/food-guide', aiLimiter, getFoodGuide);

export default router;
