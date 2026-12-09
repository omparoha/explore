import { Router } from 'express';
import { getAttractions } from '../controllers/attractionController.js';

const router = Router();
router.get('/', getAttractions);

export default router;
