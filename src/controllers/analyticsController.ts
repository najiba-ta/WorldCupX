import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import Team from '../models/Team';
import Prediction from '../models/Prediction';
import User from '../models/User';
import mongoose from 'mongoose';

/**
 * Controller to compile football and prediction analytics statistics for WorldCup Dashboard.
 */
export const getAnalytics = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawUserId = req.user?.userId || 'guest_user';
    const userId = rawUserId && mongoose.Types.ObjectId.isValid(rawUserId)
      ? new mongoose.Types.ObjectId(rawUserId)
      : new mongoose.Types.ObjectId('000000000000000000000000');

    // 1. Total Teams Count
    const totalTeams = await Team.countDocuments();

    // 2. Favorite Teams Count for this user
    let favoriteTeamsCount = 0;
    if (rawUserId && mongoose.Types.ObjectId.isValid(rawUserId)) {
      const user = await User.findById(userId);
      favoriteTeamsCount = user && (user as any).favoriteTeams ? (user as any).favoriteTeams.length : 0;
    }

    // 3. Total Predictions Count
    const userPredictionCount = await Prediction.countDocuments({
      $or: [
        { userId: rawUserId },
        { userId: 'guest_user' }
      ]
    });
    const totalSystemPredictions = await Prediction.countDocuments();
    const totalPredictions = Math.max(userPredictionCount, totalSystemPredictions);

    // 4. Confederation Distribution (UEFA, CONMEBOL, etc.)
    const confederationStats = await Team.aggregate([
      {
        $group: {
          _id: '$confederation',
          count: { $sum: 1 },
        },
      },
    ]);

    const confederationDistribution = confederationStats.map((item) => ({
      name: item._id,
      value: item.count,
    }));

    // 5. World Cups Won Distribution (Only for teams that won at least 1)
    const winners = await Team.find({ worldCupTitles: { $gt: 0 } }).select('name worldCupTitles');
    const worldCupsWonDistribution = winners.map((team) => ({
      name: team.name,
      value: team.worldCupTitles,
    }));

    // 6. Win Rate and Possession Stats (for Recharts)
    const teams = await Team.find({}).sort({ fifaRanking: 1 });
    const performanceStats = teams.map((team) => {
      const wins = team.worldCupTitles * 15 + (20 - team.fifaRanking) * 2 + 10;
      const possession = 65 - team.fifaRanking * 1.2;
      const matchesPlayed = wins + 10 + Math.floor(Math.random() * 8);
      const winRate = Math.round((wins / matchesPlayed) * 100);
      const avgAge = 24.5 + (team.fifaRanking % 3) * 0.8;

      return {
        name: team.name,
        fifaRanking: team.fifaRanking,
        winRate,
        possession: Math.round(possession),
        averageAge: parseFloat(avgAge.toFixed(1)),
        worldCupTitles: team.worldCupTitles,
        matchesPlayed,
        goals: wins * 2 + Math.floor(Math.random() * 10),
      };
    });

    // 7. Activity Timeline (Predictions Simulated Past 7 Days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const predictionsOverTime = await Prediction.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          predictions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const activityChart = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      const dateStr = day.toISOString().split('T')[0] || '';
      const record = predictionsOverTime.find((p) => p._id === dateStr);
      
      activityChart.push({
        date: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        predictions: record ? record.predictions : 0,
      });
    }

    res.status(200).json({
      totalTeams,
      favoriteTeamsCount,
      totalPredictions,
      confederationDistribution,
      worldCupsWonDistribution,
      performanceStats,
      activityChart,
    });
  } catch (error) {
    next(error);
  }
};
