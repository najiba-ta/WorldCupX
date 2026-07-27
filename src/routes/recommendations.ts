import { Router } from 'express';
import { 
  getLatestRecommendation, refineRecommendations, getRecommendationHistory 
} from '../controllers/recommendationController';
import { optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

// Allow optional authentication so guest or unauthenticated requests work without 401
router.use(optionalAuthenticateToken as any);

router.get('/', getLatestRecommendation as any);
router.post('/refine', refineRecommendations as any);
router.get('/history', getRecommendationHistory as any);

export default router;
