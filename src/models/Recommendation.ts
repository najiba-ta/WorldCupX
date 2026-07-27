import { Schema, model } from 'mongoose';

const recommendationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userRefinement: {
      type: String,
      default: '',
    },
    recommendations: {
      recommendedTeams: [
        {
          teamId: { type: Schema.Types.ObjectId, ref: 'Team' },
          name: { type: String, required: true },
          reason: { type: String, required: true },
        }
      ],
      recommendedPlayers: [
        {
          name: { type: String, required: true },
          team: { type: String, required: true },
          reason: { type: String, required: true },
        }
      ],
      underdogTeams: [
        {
          teamId: { type: Schema.Types.ObjectId, ref: 'Team' },
          name: { type: String, required: true },
          reason: { type: String, required: true },
        }
      ],
      recommendedMatches: [
        {
          matchName: { type: String, required: true },
          reason: { type: String, required: true },
        }
      ]
    },
    rawAIResponse: {
      type: String,
      default: '',
    }
  },
  {
    timestamps: true,
    collection: 'recommendation',
  }
);

export const Recommendation = model('Recommendation', recommendationSchema);
export default Recommendation;
