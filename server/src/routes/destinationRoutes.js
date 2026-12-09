import { Router } from 'express';
import { getOverview, getPopular, search } from '../controllers/destinationController.js';

const router = Router();
router.get('/search', search);
router.get('/popular', getPopular);
router.get('/overview', getOverview);
router.get('/:name', getOverview);

export default router;
