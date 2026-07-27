import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import Team from '../models/Team';
import User from '../models/User';
import Recommendation from '../models/Recommendation';
import { runRecommendationEngine } from '../ai/agents/recommendationEngineAgent';

/**
 * Helper to safely extract valid ObjectId or fallback to default Guest ObjectId
 */
const getValidUserId = (userId?: string): mongoose.Types.ObjectId => {
  if (userId && mongoose.Types.ObjectId.isValid(userId)) {
    return new mongoose.Types.ObjectId(userId);
  }
  return new mongoose.Types.ObjectId('000000000000000000000000');
};

/**
 * Fetch the latest recommendation for the active user.
 * Automatically runs the engine if no recommendation exists.
 */
export const getLatestRecommendation = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawUserId = req.user?.userId;
    const userId = getValidUserId(rawUserId);

    // Try finding the most recent recommendation
    const latest = await Recommendation.findOne({ userId }).sort({ createdAt: -1 });

    if (latest) {
      res.status(200).json({ recommendation: latest });
      return;
    }

    // Get user favorites if valid user ID
    let favTeamNames: string[] = [];
    if (rawUserId && mongoose.Types.ObjectId.isValid(rawUserId)) {
      const user = await User.findById(rawUserId).populate('favoriteTeams');
      if (user && (user as any).favoriteTeams) {
        favTeamNames = (user as any).favoriteTeams.map((t: any) => t.name);
      }
    }

    // Retrieve all teams to pass as reference
    const allTeams = await Team.find({});
    if (allTeams.length === 0) {
      res.status(200).json({ recommendation: null, message: 'Seeded teams not available yet.' });
      return;
    }

    const formattedTeams = allTeams.map(t => ({
      id: t._id.toString(),
      name: t.name,
      confederation: t.confederation,
      ranking: t.fifaRanking
    }));

    const result = await runRecommendationEngine(favTeamNames, formattedTeams);

    const newRecommendation = new Recommendation({
      userId,
      userRefinement: '',
      recommendations: result,
      rawAIResponse: JSON.stringify(result),
    });

    await newRecommendation.save();
    res.status(201).json({ recommendation: newRecommendation });

  } catch (error) {
    next(error);
  }
};

/**
 * Refine recommendations based on user feedback.
 */
export const refineRecommendations = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { refinement } = req.body;
    if (!refinement) {
      res.status(400).json({ error: 'Refinement instruction is required.' });
      return;
    }

    const rawUserId = req.user?.userId;
    const userId = getValidUserId(rawUserId);

    let favTeamNames: string[] = [];
    if (rawUserId && mongoose.Types.ObjectId.isValid(rawUserId)) {
      const user = await User.findById(rawUserId).populate('favoriteTeams');
      if (user && (user as any).favoriteTeams) {
        favTeamNames = (user as any).favoriteTeams.map((t: any) => t.name);
      }
    }

    const allTeams = await Team.find({});
    const formattedTeams = allTeams.map(t => ({
      id: t._id.toString(),
      name: t.name,
      confederation: t.confederation,
      ranking: t.fifaRanking
    }));

    const result = await runRecommendationEngine(favTeamNames, formattedTeams, refinement);

    const newRecommendation = new Recommendation({
      userId,
      userRefinement: refinement,
      recommendations: result,
      rawAIResponse: JSON.stringify(result),
    });

    await newRecommendation.save();
    res.status(201).json({ recommendation: newRecommendation });

  } catch (error) {
    next(error);
  }
};

/**
 * Retrieve recommendation history logs.
 */
export const getRecommendationHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawUserId = req.user?.userId;
    const userId = getValidUserId(rawUserId);

    const history = await Recommendation.find({ userId }).sort({ createdAt: -1 });
    res.status(200).json({ history });
  } catch (error) {
    next(error);
  }
};
