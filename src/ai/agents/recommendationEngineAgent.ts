import { genAI, isAIConfigured } from '../../config/ai';
import { getMockRecommendations } from './mockHelper';

export interface RecommendationEngineResult {
  recommendedTeams: { teamId: string; name: string; reason: string }[];
  recommendedPlayers: { name: string; team: string; reason: string }[];
  underdogTeams: { teamId: string; name: string; reason: string }[];
  recommendedMatches: { matchName: string; reason: string }[];
}

/**
 * Agentic AI Recommendation Engine for World Cup Fans.
 * Recommends national teams, key players to watch, underdog teams, and matchups.
 */
export const runRecommendationEngine = async (
  favTeams: string[],
  allTeams: { id: string; name: string; confederation: string; ranking: number }[],
  refinement: string = ''
): Promise<RecommendationEngineResult> => {
  
  if (!isAIConfigured()) {
    return getMockRecommendations(favTeams, allTeams);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
You are WorldMind AI, a premium FIFA World Cup recommender agent.
Analyze the user's favorite teams and preferences:
- User's Favorite Teams: ${JSON.stringify(favTeams)}
- Refinement Request (from user): "${refinement || 'None'}"

Available teams database to recommend from:
${JSON.stringify(allTeams, null, 2)}

Provide your recommendations in a JSON object with the following fields:
1. "recommendedTeams": Array of up to 3 teams from the database that match their style. Format: { "teamId": "id string", "name": "team name", "reason": "why they should follow this team" }
2. "recommendedPlayers": Array of 3 players from those teams to watch. Format: { "name": "player name", "team": "team name", "reason": "why watch this player" }
3. "underdogTeams": Array of 2 lower-ranked teams (underdogs) from the database that are exciting. Format: { "teamId": "id string", "name": "team name", "reason": "why watch this underdog" }
4. "recommendedMatches": Array of 2 potential simulated matchups they should try. Format: { "matchName": "Team A vs Team B", "reason": "tactical contrast" }

Return ONLY the raw JSON string. Do not wrap in markdown or any other characters.
`;

    const result = await model.generateContent(prompt);
    let raw = result.response.text() || '{}';

    raw = raw.trim();
    if (raw.startsWith('```json')) {
      raw = raw.substring(7);
    } else if (raw.startsWith('```')) {
      raw = raw.substring(3);
    }
    if (raw.endsWith('```')) {
      raw = raw.substring(0, raw.length - 3);
    }
    raw = raw.trim();

    const parsed = JSON.parse(raw);
    
    return {
      recommendedTeams: Array.isArray(parsed.recommendedTeams) ? parsed.recommendedTeams : [],
      recommendedPlayers: Array.isArray(parsed.recommendedPlayers) ? parsed.recommendedPlayers : [],
      underdogTeams: Array.isArray(parsed.underdogTeams) ? parsed.underdogTeams : [],
      recommendedMatches: Array.isArray(parsed.recommendedMatches) ? parsed.recommendedMatches : [],
    };

  } catch (error) {
    console.error('Recommendation Engine Agent Error:', error);
    return getMockRecommendations(favTeams, allTeams);
  }
};
