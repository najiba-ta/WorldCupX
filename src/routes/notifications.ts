import { Router } from 'express';
import {
  getNotifications,
  markNotificationRead,
  markAllRead,
  deleteNotification,
  sendAdminWarning,
} from '../controllers/notificationController';
import { optionalAuthenticateToken } from '../middleware/auth';

const router = Router();
router.use(optionalAuthenticateToken as any);

router.get('/', getNotifications as any);
router.put('/read-all', markAllRead as any);
router.put('/:id/read', markNotificationRead as any);
router.delete('/:id', deleteNotification as any);
router.post('/admin-warning', sendAdminWarning as any);

export default router;
