import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Notification from '../models/Notification';
import User from '../models/User';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    email?: string;
    role?: string;
  };
}

/**
 * Helper: Create a notification internally (called from other controllers).
 */
export const createNotification = async (params: {
  userId: string;
  type: string;
  title: string;
  message: string;
  metadata?: object;
}) => {
  try {
    await Notification.create({
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      read: false,
      metadata: params.metadata || {},
    });
  } catch (err) {
    // Fail silently — never break main flow for notification errors
    console.error('Notification create error:', err);
  }
};

/**
 * Helper: Notify ALL admin users with a notification.
 * Used when users submit new teams, players, likes, favorites, registrations.
 */
export const notifyAdmins = async (params: {
  type: string;
  title: string;
  message: string;
  metadata?: object;
}) => {
  try {
    const db = mongoose.connection.db;
    if (!db) return;

    const admins = await db.collection('user').find({ role: 'admin' }).toArray();
    for (const admin of admins) {
      const adminId = admin._id?.toString();
      if (adminId) {
        await createNotification({
          userId: adminId,
          type: params.type,
          title: params.title,
          message: params.message,
          metadata: params.metadata || {},
        });
      }
    }
  } catch (err) {
    console.error('notifyAdmins error:', err);
  }
};

/**
 * GET /api/v1/notifications
 * Get all notifications for the authenticated user.
 */
export const getNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId || userId === 'guest_user') {
      res.json({ success: true, notifications: [], unreadCount: 0 });
      return;
    }

    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(50);

    const unreadCount = await Notification.countDocuments({ userId, read: false });

    res.json({ success: true, notifications, unreadCount });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * PUT /api/v1/notifications/:id/read
 * Mark a single notification as read.
 */
export const markNotificationRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId },
      { read: true }
    );
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * PUT /api/v1/notifications/read-all
 * Mark all notifications as read.
 */
export const markAllRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId || userId === 'guest_user') {
      res.json({ success: true });
      return;
    }
    await Notification.updateMany({ userId, read: false }, { read: true });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * DELETE /api/v1/notifications/:id
 * Delete a notification.
 */
export const deleteNotification = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    await Notification.findOneAndDelete({ _id: req.params.id, userId });
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * POST /api/v1/notifications/admin-warning
 * Admin sends a warning to a user.
 */
export const sendAdminWarning = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (req.user?.role !== 'admin') {
      res.status(403).json({ success: false, error: 'Admins only.' });
      return;
    }

    const { targetUserId, message } = req.body;

    if (!targetUserId || !message) {
      res.status(400).json({ success: false, error: 'targetUserId and message are required.' });
      return;
    }

    await createNotification({
      userId: targetUserId,
      type: 'admin_warning',
      title: '⚠️ Admin Warning',
      message: message || 'You have been warned by an admin for submitting incorrect or inappropriate information. Repeated violations may result in account removal from WorldCupX.',
      metadata: { actionBy: 'admin' },
    });

    res.json({ success: true, message: 'Warning sent to user.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
