import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Team from '../models/Team';
import Player from '../models/Player';
import User from '../models/User';
import Prediction from '../models/Prediction';
import { createNotification } from './notificationController';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    email?: string;
    role?: string;
  };
}

/**
 * Get all pending submissions (Teams & Players awaiting Admin Approval).
 */
export const getPendingSubmissions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const pendingTeams = await Team.find({ status: 'pending' }).sort({ createdAt: -1 });
    const pendingPlayers = await Player.find({ status: 'pending' }).sort({ createdAt: -1 });

    res.json({
      success: true,
      pendingTeams,
      pendingPlayers,
      totalPending: pendingTeams.length + pendingPlayers.length,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Get full system stats for Admin Control Center.
 */
export const getAdminStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const totalUsers = await User.countDocuments();
    const pendingTeamsCount = await Team.countDocuments({ status: 'pending' });
    const pendingPlayersCount = await Player.countDocuments({ status: 'pending' });
    const approvedTeamsCount = await Team.countDocuments({ status: 'approved' });
    const approvedPlayersCount = await Player.countDocuments({ status: 'approved' });
    const totalPredictionsCount = await Prediction.countDocuments();
    const featuredTeamsCount = await Team.countDocuments({ isFeatured: true });
    const featuredPlayersCount = await Player.countDocuments({ isFeatured: true });

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalPending: pendingTeamsCount + pendingPlayersCount,
        pendingTeamsCount,
        pendingPlayersCount,
        approvedTeamsCount,
        approvedPlayersCount,
        totalPredictionsCount,
        featuredTeamsCount,
        featuredPlayersCount,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Update Team Status (Approve or Reject).
 */
export const updateTeamStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.body; // 'approved' | 'pending' | 'rejected'
    const team = await Team.findById(req.params.id);

    if (!team) {
      res.status(404).json({ success: false, error: 'Team not found.' });
      return;
    }

    const creatorId = team.creatorId?.toString();

    if (status === 'rejected') {
      if (creatorId) {
        await createNotification({
          userId: creatorId,
          type: 'post_rejected',
          title: '❌ Team Submission Rejected',
          message: `Your submission for team "${team.name}" has been reviewed and rejected by an admin. Please ensure submitted information is accurate and complete before resubmitting.`,
          metadata: { itemName: team.name, itemType: 'team' },
        });
      }
      await Team.findByIdAndDelete(req.params.id);
      res.json({ success: true, message: 'Team submission rejected and removed.' });
      return;
    }

    team.status = status || 'approved';
    await team.save();

    if (creatorId && status === 'approved') {
      await createNotification({
        userId: creatorId,
        type: 'post_approved',
        title: '✅ Team Submission Approved!',
        message: `Great news! Your submission for team "${team.name}" has been approved by an admin and is now live on WorldCupX for everyone to see.`,
        metadata: { itemId: team._id?.toString(), itemName: team.name, itemType: 'team' },
      });
    }

    res.json({ success: true, team, message: `Team status updated to ${team.status}.` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Toggle Team Featured status.
 */
export const toggleTeamFeatured = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const team = await Team.findById(req.params.id);

    if (!team) {
      res.status(404).json({ success: false, error: 'Team not found.' });
      return;
    }

    team.isFeatured = !team.isFeatured;
    await team.save();

    res.json({
      success: true,
      team,
      message: team.isFeatured ? 'Team marked as featured!' : 'Team removed from featured.',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Update Player Status (Approve or Reject).
 */
export const updatePlayerStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.body;
    const player = await Player.findById(req.params.id);

    if (!player) {
      res.status(404).json({ success: false, error: 'Player not found.' });
      return;
    }

    const creatorId = (player as any).creatorId?.toString();

    if (status === 'rejected') {
      if (creatorId) {
        await createNotification({
          userId: creatorId,
          type: 'post_rejected',
          title: '❌ Player Submission Rejected',
          message: `Your submission for player "${player.name}" has been reviewed and rejected by an admin. Please ensure submitted information is accurate and complete before resubmitting.`,
          metadata: { itemName: player.name, itemType: 'player' },
        });
      }
      await Player.findByIdAndDelete(req.params.id);
      res.json({ success: true, message: 'Player submission rejected and removed.' });
      return;
    }

    player.status = status || 'approved';
    await player.save();

    if (creatorId && status === 'approved') {
      await createNotification({
        userId: creatorId,
        type: 'post_approved',
        title: '✅ Player Submission Approved!',
        message: `Your submission for player "${player.name}" has been approved by an admin and is now live on WorldCupX Top Players directory!`,
        metadata: { itemId: (player as any)._id?.toString(), itemName: player.name, itemType: 'player' },
      });
    }

    res.json({ success: true, player, message: `Player status updated to ${player.status}.` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Toggle Player Featured status.
 */
export const togglePlayerFeatured = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const player = await Player.findById(req.params.id);

    if (!player) {
      res.status(404).json({ success: false, error: 'Player not found.' });
      return;
    }

    player.isFeatured = !player.isFeatured;
    await player.save();

    res.json({
      success: true,
      player,
      message: player.isFeatured ? 'Player marked as featured!' : 'Player removed from featured.',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * PUT /api/v1/admin/teams/:id/edit - Edit full team info (admin only).
 */
export const editTeamInfo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const updates = req.body;
    const team = await Team.findById(req.params.id);

    if (!team) {
      res.status(404).json({ success: false, error: 'Team not found.' });
      return;
    }

    const fields = ['name', 'confederation', 'fifaRanking', 'squadSize', 'worldCupTitles', 'coach', 'imageUrl', 'description', 'history', 'topPlayers', 'recentForm', 'achievements', 'status'];
    for (const field of fields) {
      if (updates[field] !== undefined) {
        (team as any)[field] = updates[field];
      }
    }

    await team.save();
    res.json({ success: true, team, message: 'Team info updated by admin.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * PUT /api/v1/admin/players/:id/edit - Edit full player info and image (admin only).
 */
export const editPlayerInfo = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const updates = req.body;
    const player = await Player.findById(req.params.id);

    if (!player) {
      res.status(404).json({ success: false, error: 'Player not found.' });
      return;
    }

    const fields = ['name', 'currentClub', 'nationalTeam', 'position', 'jerseyNumber', 'age', 'matchesPlayed', 'goals', 'assists', 'yellowCards', 'redCards', 'foulsCommitted', 'imageUrl', 'personalAchievements', 'nationalAchievements', 'goodRecords', 'badRecords', 'ranking', 'status'];
    for (const field of fields) {
      if (updates[field] !== undefined) {
        (player as any)[field] = updates[field];
      }
    }

    await player.save();
    res.json({ success: true, player, message: 'Player info updated by admin.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * GET /api/v1/admin/users - List all registered users (admin only).
 */
export const listUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const db = mongoose.connection.db;
    if (!db) {
      res.status(500).json({ success: false, error: 'DB not ready.' });
      return;
    }

    const users = await db.collection('user').find({}, {
      projection: { password: 0, hashedPassword: 0 },
    }).sort({ createdAt: -1 }).limit(200).toArray();

    res.json({ success: true, users, total: users.length });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
