import { Router } from 'express';
import {
  listPlayers, getPlayer, createPlayer, deletePlayer, 
  toggleLikePlayer, toggleFavoritePlayer, getFavoritePlayers
} from '../controllers/playerController';
import { optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

router.use(optionalAuthenticateToken as any);

router.get('/', listPlayers as any);
router.get('/user/favorites', getFavoritePlayers as any);
router.get('/:id', getPlayer as any);

router.post('/', createPlayer as any);
router.delete('/:id', deletePlayer as any);
router.post('/:id/like', toggleLikePlayer as any);
router.post('/:id/favorite', toggleFavoritePlayer as any);

export default router;
