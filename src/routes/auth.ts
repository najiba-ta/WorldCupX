import { Router } from 'express';
import { register, login, getMe, notifyRegister } from '../controllers/authController';
import { authenticateToken, optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticateToken as any, getMe as any);

// Called after Better Auth registers a user to trigger welcome + admin notifications
router.post('/notify-register', optionalAuthenticateToken as any, notifyRegister as any);

export default router;
