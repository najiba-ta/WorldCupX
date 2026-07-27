import { Router } from 'express';
import { getAnalytics } from '../controllers/analyticsController';
import { optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

// Allow optional authentication so guest or unauthenticated requests work without 401
router.get('/', optionalAuthenticateToken as any, getAnalytics as any);

export default router;
