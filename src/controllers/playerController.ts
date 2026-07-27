import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Player from '../models/Player';
import User from '../models/User';
import { createNotification, notifyAdmins } from './notificationController';

interface AuthRequest extends Request {
  user?: {
    userId: string;
    email?: string;
    role?: string;
  };
}

/**
 * List all players with optional search, position filter, sorting, and pagination.
 */
export const listPlayers = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      search = '',
      position,
      sortBy = 'ranking',
      order,
      page = '1',
      limit = '50',
      status,
    } = req.query;

    const query: any = {};

    if (status && status !== 'all') {
      query.status = status;
    } else if (!status) {
      query.status = { $ne: 'pending' };
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { currentClub: { $regex: search, $options: 'i' } },
        { nationalTeam: { $regex: search, $options: 'i' } },
      ];
    }

    if (position && position !== 'all') {
      query.position = position;
    }

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    const defaultOrder = sortBy === 'ranking' ? 1 : -1;
    const sortOrder = order ? (order === 'asc' ? 1 : -1) : defaultOrder;
    const sortObj: any = {};
    sortObj[sortBy as string] = sortOrder;

    const players = await Player.find(query)
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum);

    const total = await Player.countDocuments(query);

    res.json({
      success: true,
      players,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Get details of a single player by ID.
 */
export const getPlayer = async (req: Request, res: Response): Promise<void> => {
  try {
    const player = await Player.findById(req.params.id);
    if (!player) {
      res.status(404).json({ success: false, error: 'Player not found.' });
      return;
    }
    res.json({ success: true, player });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Create a new player.
 */
export const createPlayer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      name,
      currentClub,
      nationalTeam,
      position,
      jerseyNumber,
      age,
      matchesPlayed,
      goals,
      assists,
      yellowCards,
      redCards,
      foulsCommitted,
      personalAchievements = [],
      nationalAchievements = [],
      goodRecords = [],
      badRecords = [],
      imageUrl,
    } = req.body;

    if (!name || !currentClub || !nationalTeam || !position) {
      res.status(400).json({ success: false, error: 'Name, current club, national team, and position are required.' });
      return;
    }

    const trimmedName = name.trim();
    const existing = await Player.findOne({ name: { $regex: new RegExp(`^${trimmedName}$`, 'i') } });

    const parseList = (input: any) => {
      if (Array.isArray(input)) return input;
      if (typeof input === 'string') return input.split(',').map((s) => s.trim()).filter(Boolean);
      return [];
    };

    if (existing) {
      existing.currentClub = currentClub;
      existing.nationalTeam = nationalTeam;
      existing.position = position;
      if (jerseyNumber) existing.jerseyNumber = Number(jerseyNumber);
      if (age) existing.age = Number(age);
      if (matchesPlayed !== undefined) existing.matchesPlayed = Number(matchesPlayed);
      if (goals !== undefined) existing.goals = Number(goals);
      if (assists !== undefined) existing.assists = Number(assists);
      if (yellowCards !== undefined) existing.yellowCards = Number(yellowCards);
      if (redCards !== undefined) existing.redCards = Number(redCards);
      if (foulsCommitted !== undefined) existing.foulsCommitted = Number(foulsCommitted);
      if (imageUrl) existing.imageUrl = imageUrl;
      existing.personalAchievements = parseList(personalAchievements);
      existing.nationalAchievements = parseList(nationalAchievements);
      existing.goodRecords = parseList(goodRecords);
      existing.badRecords = parseList(badRecords);

      await existing.save();
      res.status(200).json({ success: true, player: existing, updated: true });
      return;
    }

    const playerStatus = req.user?.role === 'admin' ? 'approved' : 'pending';

    const player = new Player({
      name: trimmedName,
      currentClub,
      nationalTeam,
      position,
      jerseyNumber: Number(jerseyNumber) || 10,
      age: Number(age) || 25,
      matchesPlayed: Number(matchesPlayed) || 0,
      goals: Number(goals) || 0,
      assists: Number(assists) || 0,
      yellowCards: Number(yellowCards) || 0,
      redCards: Number(redCards) || 0,
      foulsCommitted: Number(foulsCommitted) || 0,
      personalAchievements: parseList(personalAchievements),
      nationalAchievements: parseList(nationalAchievements),
      goodRecords: parseList(goodRecords),
      badRecords: parseList(badRecords),
      imageUrl: imageUrl || '',
      status: playerStatus,
    });

    await player.save();

    // Notify admins about new player submission
    if (req.user?.role !== 'admin') {
      const submitterName = req.user?.email || 'A user';
      await notifyAdmins({
        type: 'post_submitted',
        title: '🆕 New Player Submission',
        message: `${submitterName} submitted a new player profile: "${player.name}" (${player.currentClub}). Review and approve or reject in the admin panel.`,
        metadata: { itemId: (player as any)._id?.toString(), itemName: player.name, itemType: 'player' },
      });
    }

    res.status(201).json({ success: true, player });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Delete a player.
 */
export const deletePlayer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const player = await Player.findById(req.params.id);
    if (!player) {
      res.status(404).json({ success: false, error: 'Player not found.' });
      return;
    }

    await Player.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Player profile deleted successfully.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Toggle Like or Unlike on a player.
 */
export const toggleLikePlayer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { action } = req.body; // 'like' | 'unlike'
    const userId = req.user?.userId || 'guest_user';
    const playerId = req.params.id;
    const player = await Player.findById(playerId);

    if (!player) {
      res.status(404).json({ success: false, error: 'Player not found.' });
      return;
    }

    const likedIndex = player.likedBy.indexOf(userId);
    const unlikedIndex = player.unlikedBy.indexOf(userId);

    if (action === 'like') {
      if (likedIndex > -1) {
        // Toggle off like
        player.likedBy.splice(likedIndex, 1);
        player.likesCount = Math.max(0, player.likesCount - 1);
      } else {
        // Add like, remove unlike if present
        player.likedBy.push(userId);
        player.likesCount += 1;
        if (unlikedIndex > -1) {
          player.unlikedBy.splice(unlikedIndex, 1);
          player.unlikesCount = Math.max(0, player.unlikesCount - 1);
        }
      }
    } else if (action === 'unlike') {
      if (unlikedIndex > -1) {
        // Toggle off unlike
        player.unlikedBy.splice(unlikedIndex, 1);
        player.unlikesCount = Math.max(0, player.unlikesCount - 1);
      } else {
        // Add unlike, remove like if present
        player.unlikedBy.push(userId);
        player.unlikesCount += 1;
        if (likedIndex > -1) {
          player.likedBy.splice(likedIndex, 1);
          player.likesCount = Math.max(0, player.likesCount - 1);
        }
      }
    }

    await player.save();

    // Notify all users who favorited this player that someone liked it
    if (action === 'like' && userId !== 'guest_user') {
      try {
        const db = mongoose.connection.db;
        const playerId = (player as any)._id?.toString() as string | undefined;
        if (db && playerId) {
          // Find users who have this player in their favoritePlayers
          const fans = await db.collection('user').find({
            favoritePlayers: { $in: [new mongoose.Types.ObjectId(playerId), playerId] },
          }).toArray();

          for (const fan of fans) {
            const fanId = fan._id?.toString();
            if (fanId && fanId !== userId) {
              await createNotification({
                userId: fanId,
                type: 'like_received',
                title: '👍 Someone liked your favorite player!',
                message: `A fan just liked ${player.name}, one of your favorite football stars on WorldCupX!`,
                metadata: { itemId: playerId, itemName: player.name, itemType: 'player' },
              });
            }
          }
        }
      } catch (_) { /* Fail silently */ }

      // Notify admins about like activity
      await notifyAdmins({
        type: 'user_activity',
        title: '❤️ Player Like Activity',
        message: `A user liked the player profile: "${player.name}" (${player.currentClub}).`,
        metadata: { itemId: playerId, itemName: player.name, itemType: 'player' },
      });
    }

    res.json({
      success: true,
      likesCount: player.likesCount,
      unlikesCount: player.unlikesCount,
      hasLiked: player.likedBy.includes(userId),
      hasUnliked: player.unlikedBy.includes(userId),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Toggle player as favorite for logged-in user.
 */
export const toggleFavoritePlayer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const playerId = req.params.id;

    const player = await Player.findById(playerId);
    if (!player) {
      res.status(404).json({ success: false, error: 'Player not found.' });
      return;
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      res.json({ success: true, favorited: true, message: 'Favorited as guest.' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.json({ success: true, favorited: true, message: 'Favorited.' });
      return;
    }

    const favoritePlayers = (user as any).favoritePlayers || [];
    const isFav = favoritePlayers.map((id: any) => id.toString()).includes(playerId);

    if (isFav) {
      await User.findByIdAndUpdate(userId, { $pull: { favoritePlayers: playerId } });
      res.json({ success: true, favorited: false, message: 'Removed from favorite players.' });
    } else {
      await User.findByIdAndUpdate(userId, { $addToSet: { favoritePlayers: playerId } });

      // Notify admins about new favorite
      await notifyAdmins({
        type: 'user_activity',
        title: '⭐ Player Favorited',
        message: `A user added "${player.name}" (${player.currentClub}) to their favourite players list on WorldCupX.`,
        metadata: { itemId: playerId, itemName: player.name, itemType: 'player' },
      });

      res.json({ success: true, favorited: true, message: 'Added to favorite players.' });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Get all favorite players of user.
 */
export const getFavoritePlayers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      res.json({ success: true, favorites: [] });
      return;
    }

    const user = await User.findById(userId).populate('favoritePlayers');
    if (!user) {
      res.json({ success: true, favorites: [] });
      return;
    }
    res.json({ success: true, favorites: (user as any).favoritePlayers || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
