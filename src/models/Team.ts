import { Schema, model } from 'mongoose';

const teamSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Team name is required'],
      unique: true,
      trim: true,
    },
    confederation: {
      type: String,
      required: [true, 'Confederation is required'],
      enum: ['UEFA', 'CONMEBOL', 'CAF', 'AFC', 'CONCACAF', 'OFC'],
      trim: true,
    },
    fifaRanking: {
      type: Number,
      required: [true, 'FIFA ranking is required'],
      min: 1,
    },
    squadSize: {
      type: Number,
      required: [true, 'Squad size is required'],
      default: 26,
    },
    worldCupTitles: {
      type: Number,
      required: [true, 'World Cup titles count is required'],
      default: 0,
      min: 0,
    },
    coach: {
      type: String,
      required: [true, 'Coach name is required'],
      trim: true,
    },
    topPlayers: {
      type: [String],
      default: [],
    },
    recentForm: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      default: '',
    },
    history: {
      type: String,
      default: '',
    },
    achievements: {
      type: [String],
      default: [],
    },
    imageUrl: {
      type: String,
      default: '',
    },
    creatorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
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
    collection: 'team',
  }
);

export interface TeamDocument {
  _id?: any;
  name: string;
  confederation: string;
  fifaRanking: number;
  squadSize: number;
  worldCupTitles: number;
  coach: string;
  topPlayers: string[];
  recentForm: string[];
  description: string;
  history: string;
  achievements: string[];
  imageUrl: string;
  creatorId?: any;
  status?: string;
  isFeatured?: boolean;
}

export const Team = model<TeamDocument>('Team', teamSchema);
export default Team;
