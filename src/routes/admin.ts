import { Router } from 'express';
import { 
  getPendingSubmissions, getAdminStats, 
  updateTeamStatus, toggleTeamFeatured, 
  updatePlayerStatus, togglePlayerFeatured,
  editTeamInfo, editPlayerInfo, listUsers,
} from '../controllers/adminController';
import { optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

router.use(optionalAuthenticateToken as any);

router.get('/pending', getPendingSubmissions as any);
router.get('/stats', getAdminStats as any);
router.get('/users', listUsers as any);

router.put('/teams/:id/status', updateTeamStatus as any);
router.put('/teams/:id/feature', toggleTeamFeatured as any);
router.put('/teams/:id/edit', editTeamInfo as any);

router.put('/players/:id/status', updatePlayerStatus as any);
router.put('/players/:id/feature', togglePlayerFeatured as any);
router.put('/players/:id/edit', editPlayerInfo as any);

export default router;
