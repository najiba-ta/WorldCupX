import { Schema, model } from 'mongoose';

const predictionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.Mixed,
      ref: 'User',
      index: true,
    },
    team1Name: {
      type: String,
      required: true,
    },
    team2Name: {
      type: String,
      required: true,
    },
    inputs: {
      team1Form: { type: String, default: '' },
      team2Form: { type: String, default: '' },
      team1Injuries: { type: String, default: '' },
      team2Injuries: { type: String, default: '' },
      weather: { type: String, default: '' },
      venue: { type: String, default: '' },
    },
    result: {
      winningProbabilityTeam1: { type: Number, required: true },
      winningProbabilityDraw: { type: Number, required: true },
      winningProbabilityTeam2: { type: Number, required: true },
      expectedGoalsTeam1: { type: Number, required: true },
      expectedGoalsTeam2: { type: Number, required: true },
      keyPlayersTeam1: { type: [String], default: [] },
      keyPlayersTeam2: { type: [String], default: [] },
      predictionSummary: { type: String, required: true },
      confidenceScore: { type: Number, required: true },
    },
  },
  {
    timestamps: true,
    collection: 'prediction',
  }
);

export const Prediction = model('Prediction', predictionSchema);
export default Prediction;
