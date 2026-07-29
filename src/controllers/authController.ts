import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User';
import jwt from 'jsonwebtoken';
import { AuthRequest } from '../middleware/auth';
import { createNotification, notifyAdmins } from './notificationController';

const generateToken = (userId: string, email: string): string => {
  const secret = process.env.JWT_SECRET || 'documind_secret_key_12345';
  return jwt.sign({ userId, email }, secret, { expiresIn: '7d' });
};

/**
 * Controller to handle user registration.
 */
export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({ error: 'Please provide all required fields (name, email, password)' });
      return;
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400).json({ error: 'An account with this email already exists' });
      return;
    }

    const user = new User({ 
      name, 
      email, 
      password,
      role: role || 'user',
      favoriteTeams: [],
    });
    await user.save();

    const token = generateToken(user._id.toString(), user.email);

    // Fire register notification (to the new user)
    await createNotification({
      userId: user._id.toString(),
      type: 'register',
      title: '🎉 Welcome to WorldCupX!',
      message: `Hello ${user.name}! Your account has been created successfully. You can now explore teams, top players, simulate match predictions and build your own favourite football universe!`,
    });

    // Notify all admins about the new registration
    await notifyAdmins({
      type: 'user_activity',
      title: '👤 New User Registered',
      message: `A new user just joined WorldCupX: ${user.name} (${user.email}). The platform is growing!`,
      metadata: { itemName: user.name, actionBy: user.email },
    });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        favoriteTeams: user.favoriteTeams,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Controller to handle user login.
 */
export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Please provide both email and password' });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password credentials' });
      return;
    }

    // Call comparing method on User document
    const isMatch = await (user as any).comparePassword(password);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password credentials' });
      return;
    }

    const token = generateToken(user._id.toString(), user.email);

    // Fire login notification
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    await createNotification({
      userId: user._id.toString(),
      type: 'login',
      title: '🔐 Login Successful',
      message: `Welcome back, ${user.name}! You logged in on ${dateStr} at ${timeStr}. If this wasn't you, please secure your account immediately.`,
    });

    res.status(200).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        favoriteTeams: user.favoriteTeams,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Controller to fetch active authenticated user profile.
 */
export const getMe = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized request' });
      return;
    }

    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      res.status(404).json({ error: 'User does not exist' });
      return;
    }

    res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: (user as any).role || 'user',
        favoriteTeams: (user as any).favoriteTeams || [],
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Controller to trigger registration notifications (welcome for new user & alert for admins).
 * Called immediately after user creation via Better Auth or custom auth.
 */
export const notifyRegister = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email } = req.body;
    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    const db = mongoose.connection.db;
    let userId: string | null = null;

    if (db) {
      const dbUser = await db.collection('user').findOne({ email: email.toLowerCase() });
      if (dbUser) {
        userId = dbUser._id.toString();
      }
    }

    if (userId) {
      // Welcome Notification to the newly registered user
      await createNotification({
        userId,
        type: 'register',
        title: '🎉 Welcome to WorldCupX!',
        message: `Hello ${name || 'Football Fan'}! Your account has been created successfully. Explore teams, top players, match predictions, and build your football universe!`,
      });
    }

    // Alert all admins about the new registration
    await notifyAdmins({
      type: 'user_activity',
      title: '👤 New User Registered',
      message: `A new user just joined WorldCupX: "${name || 'User'}" (${email}).`,
      metadata: { itemName: name || email, actionBy: email },
    });

    res.status(200).json({ success: true, message: 'Registration notifications triggered.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
