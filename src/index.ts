import express from 'express';
import dotenv from 'dotenv';
const result = dotenv.config();
console.log('Dotenv Load Result:', result);
console.log('Process CWD:', process.cwd());
console.log('GEMINI_API_KEY from env:', process.env.GEMINI_API_KEY);

import cors from 'cors';
import mongoose from 'mongoose';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import teamRoutes from './routes/teams';
import predictionRoutes from './routes/predictions';
import chatRoutes from './routes/chats';
import analyticsRoutes from './routes/analytics';
import aiRoutes from './routes/ai';
import recommendationRoutes from './routes/recommendations';
import playerRoutes from './routes/players';
import adminRoutes from './routes/admin';
import notificationRoutes from './routes/notifications';
import { publicGeneralChatStream } from './controllers/chatController';

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS allowing credentials-based communication dynamically
app.use(cors({
  origin: (origin, callback) => {
    callback(null, true);
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Base Route check
app.get('/', (req, res) => {
  res.send('WorldMind AI Server API is operational!');
});

// Route Alias for public general chat stream (Handles GET & POST)
app.all('/api/v1/documents/public/general/chat-stream', publicGeneralChatStream as any);

// Mount Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/teams', teamRoutes);
app.use('/api/v1/predictions', predictionRoutes);
app.use('/api/v1/chats', chatRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/recommendations', recommendationRoutes);
app.use('/api/v1/players', playerRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/notifications', notificationRoutes);

// Apply Centralized Error Handler Middleware (placed after routes)
app.use(errorHandler as any);

// Connect using MONGO_URI (with fallback to MONGODB_URI)
const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/worldcup';

mongoose.connect(mongoUri)
  .then(() => {
    console.log("Connected to MongoDB successfully");
    app.listen(PORT, () => {
      console.log(`Server is listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB Connection Error:", err);
    process.exit(1);
  });
