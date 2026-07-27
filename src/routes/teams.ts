import { Router } from 'express';
import { 
  listTeams, getTeam, createTeam, deleteTeam, toggleFavorite, getFavorites 
} from '../controllers/teamController';
import { optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

// Allow optional authentication so guest or unauthenticated requests work without 401/403
router.get('/', listTeams as any);
router.get('/user/favorites', optionalAuthenticateToken as any, getFavorites as any);
router.get('/:id', getTeam as any);

router.post('/', optionalAuthenticateToken as any, createTeam as any);
router.delete('/:id', optionalAuthenticateToken as any, deleteTeam as any);
router.post('/:id/favorite', optionalAuthenticateToken as any, toggleFavorite as any);

export default router;
