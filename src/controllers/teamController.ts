import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Team from '../models/Team';
import User from '../models/User';
import { notifyAdmins } from './notificationController';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    email?: string;
    role?: string;
  };
}

/**
 * List all teams (publicly or for logged-in user).
 * Supports search (name, coach), filters (confederation, minWorldCupTitles, maxFifaRanking),
 * sorting, and pagination.
 */
export const listTeams = async (req: Request, res: Response): Promise<void> => {
  try {
    const { 
      search = '', 
      confederation, 
      minTitles, 
      maxRanking, 
      sortBy = 'fifaRanking', 
      order = 'asc', 
      page = '1', 
      limit = '8',
      status,
    } = req.query;

    const query: any = {};

    if (status && status !== 'all') {
      query.status = status;
    } else if (!status) {
      query.status = { $ne: 'pending' };
    }

    // Search query matches name or coach
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { coach: { $regex: search, $options: 'i' } },
      ];
    }

    // Confederation filter
    if (confederation) {
      query.confederation = confederation;
    }

    // World Cup Titles filter
    if (minTitles) {
      query.worldCupTitles = { $gte: parseInt(minTitles as string, 10) };
    }

    // FIFA Ranking filter
    if (maxRanking) {
      query.fifaRanking = { $lte: parseInt(maxRanking as string, 10) };
    }

    // Pagination
    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // Sorting
    const sortOrder = order === 'desc' ? -1 : 1;
    const sortObj: any = {};
    sortObj[sortBy as string] = sortOrder;

    const teams = await Team.find(query)
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum);

    const total = await Team.countDocuments(query);

    res.json({
      success: true,
      teams,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Get details of a single team by ID.
 */
export const getTeam = async (req: Request, res: Response): Promise<void> => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      res.status(404).json({ success: false, error: 'Team not found.' });
      return;
    }
    res.json({ success: true, team });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Create or update team profile (Auto-upserts if team name exists).
 */
export const createTeam = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { 
      name, 
      confederation, 
      fifaRanking, 
      squadSize, 
      worldCupTitles, 
      coach, 
      topPlayers = [], 
      recentForm = [], 
      description = '', 
      history = '', 
      achievements = [], 
      imageUrl = '' 
    } = req.body;

    if (!name || !confederation || fifaRanking === undefined) {
      res.status(400).json({ success: false, error: 'Name, Confederation, and FIFA Ranking are required fields.' });
      return;
    }

    const trimmedName = name.trim();
    const existing = await Team.findOne({ name: { $regex: new RegExp(`^${trimmedName}$`, 'i') } });

    const creatorId = (req.user?.userId && mongoose.Types.ObjectId.isValid(req.user.userId))
      ? new mongoose.Types.ObjectId(req.user.userId)
      : undefined;

    const parsedTopPlayers = Array.isArray(topPlayers) ? topPlayers : typeof topPlayers === 'string' ? topPlayers.split(',').map((p: string) => p.trim()).filter(Boolean) : [];
    const parsedRecentForm = Array.isArray(recentForm) ? recentForm : typeof recentForm === 'string' ? recentForm.split(',').map((f: string) => f.trim().toUpperCase()).filter(Boolean) : ['W', 'D', 'W'];
    const parsedAchievements = Array.isArray(achievements) ? achievements : typeof achievements === 'string' ? achievements.split(',').map((a: string) => a.trim()).filter(Boolean) : [];

    // Upsert / update existing team if already in database
    if (existing) {
      existing.confederation = confederation;
      existing.fifaRanking = Number(fifaRanking);
      existing.squadSize = Number(squadSize) || 26;
      existing.worldCupTitles = Number(worldCupTitles) || 0;
      if (coach) existing.coach = coach;
      if (parsedTopPlayers.length > 0) existing.topPlayers = parsedTopPlayers;
      if (parsedRecentForm.length > 0) existing.recentForm = parsedRecentForm;
      if (description) existing.description = description;
      if (history) existing.history = history;
      if (parsedAchievements.length > 0) existing.achievements = parsedAchievements;
      if (imageUrl) existing.imageUrl = imageUrl;
      if (creatorId) existing.creatorId = creatorId;

      await existing.save();
      res.status(200).json({ success: true, team: existing, updated: true });
      return;
    }

    const teamStatus = req.user?.role === 'admin' ? 'approved' : 'pending';

    // Create new team
    const team = new Team({
      name: trimmedName,
      confederation,
      fifaRanking: Number(fifaRanking),
      squadSize: Number(squadSize) || 26,
      worldCupTitles: Number(worldCupTitles) || 0,
      coach: coach || 'Head Coach',
      topPlayers: parsedTopPlayers,
      recentForm: parsedRecentForm,
      description: description || `${trimmedName} national football team profile.`,
      history: history || `Historical performance and records for ${trimmedName}.`,
      achievements: parsedAchievements,
      imageUrl: imageUrl || '',
      creatorId,
      status: teamStatus,
    });

    await team.save();

    // Notify admins about new team submission
    if (req.user?.role !== 'admin') {
      const submitter = req.user?.email || 'A user';
      await notifyAdmins({
        type: 'post_submitted',
        title: '🆕 New Team Submission',
        message: `${submitter} submitted a new team profile: "${team.name}" (${team.confederation}). Review and approve or reject in the admin panel.`,
        metadata: { itemId: (team as any)._id?.toString(), itemName: team.name, itemType: 'team' },
      });
    }

    res.status(201).json({ success: true, team });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Delete a team.
 */
export const deleteTeam = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      res.status(404).json({ success: false, error: 'Team not found.' });
      return;
    }

    const userId = req.user?.userId;
    if (userId && mongoose.Types.ObjectId.isValid(userId)) {
      const userDoc = await User.findById(userId);
      if (userDoc?.role !== 'admin' && team.creatorId && team.creatorId.toString() !== userId) {
        res.status(403).json({ success: false, error: 'Permission denied. You can only delete teams you created.' });
        return;
      }
    }

    await Team.findByIdAndDelete(req.params.id);
    
    // Remove from user favorites
    await User.updateMany(
      { favoriteTeams: req.params.id as any },
      { $pull: { favoriteTeams: req.params.id as any } }
    );

    res.json({ success: true, message: 'Team deleted successfully.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Toggle team as favorite for logged-in user.
 */
export const toggleFavorite = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const teamId = req.params.id;

    const team = await Team.findById(teamId);
    if (!team) {
      res.status(404).json({ success: false, error: 'Team not found.' });
      return;
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      res.json({ success: true, favorited: true, message: 'Favorited.' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.json({ success: true, favorited: true, message: 'Favorited.' });
      return;
    }

    const favoriteTeams = (user as any).favoriteTeams || [];
    const isFav = favoriteTeams.map((id: any) => id.toString()).includes(teamId);

    if (isFav) {
      await User.findByIdAndUpdate(userId, { $pull: { favoriteTeams: teamId } });
      res.json({ success: true, favorited: false, message: 'Removed from favorites.' });
    } else {
      await User.findByIdAndUpdate(userId, { $addToSet: { favoriteTeams: teamId } });

      // Notify admins about new team favorite
      await notifyAdmins({
        type: 'user_activity',
        title: '❤️ Team Favorited',
        message: `A user added the team "${team.name}" (${team.confederation}) to their favourites on WorldCupX.`,
        metadata: { itemId: teamId, itemName: team.name, itemType: 'team' },
      });

      res.json({ success: true, favorited: true, message: 'Added to favorites.' });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Get all favorite teams of the authenticated user.
 */
export const getFavorites = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      res.json({ success: true, favorites: [] });
      return;
    }

    const user = await User.findById(userId).populate('favoriteTeams');
    if (!user) {
      res.json({ success: true, favorites: [] });
      return;
    }
    res.json({ success: true, favorites: (user as any).favoriteTeams || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
