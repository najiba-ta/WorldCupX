import { Schema, model } from 'mongoose';

const playerSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Player name is required'],
      unique: true,
      trim: true,
    },
    ranking: {
      type: Number,
      default: 99,
      index: true,
    },
    currentClub: {
      type: String,
      required: [true, 'Current club is required'],
      trim: true,
    },
    nationalTeam: {
      type: String,
      required: [true, 'National team is required'],
      trim: true,
    },
    position: {
      type: String,
      required: [true, 'Position is required'],
      enum: ['Forward', 'Midfielder', 'Defender', 'Goalkeeper'],
      trim: true,
    },
    jerseyNumber: {
      type: Number,
      default: 10,
    },
    age: {
      type: Number,
      required: true,
    },
    matchesPlayed: {
      type: Number,
      default: 0,
    },
    goals: {
      type: Number,
      default: 0,
    },
    assists: {
      type: Number,
      default: 0,
    },
    yellowCards: {
      type: Number,
      default: 0,
    },
    redCards: {
      type: Number,
      default: 0,
    },
    foulsCommitted: {
      type: Number,
      default: 0,
    },
    personalAchievements: {
      type: [String],
      default: [],
    },
    nationalAchievements: {
      type: [String],
      default: [],
    },
    goodRecords: {
      type: [String],
      default: [],
    },
    badRecords: {
      type: [String],
      default: [],
    },
    imageUrl: {
      type: String,
      default: '',
    },
    likesCount: {
      type: Number,
      default: 0,
    },
    unlikesCount: {
      type: Number,
      default: 0,
    },
    likedBy: {
      type: [Schema.Types.Mixed],
      default: [],
    },
    unlikedBy: {
      type: [Schema.Types.Mixed],
      default: [],
    },
    status: {
      type: String,
      enum: ['pending', 'approved'],
      default: 'approved',
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'player',
  }
);

export const Player = model('Player', playerSchema);
export default Player;
