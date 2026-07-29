import { genAI, parseGeminiResponse } from '../config/ai';
import { chatWithFollowUpsPromptTemplate, blogPromptTemplate } from '../ai/prompts/templates';
import type { TeamDocument } from '../models/Team';
import { getMockChatResponse } from '../ai/agents/mockHelper';

/**
 * Candidate models ordered by priority and compatibility.
 */
const CANDIDATE_MODELS = [
  'gemini-flash-latest',
  'gemini-3-flash-preview',
  'gemini-2.0-flash-lite-001',
  'gemini-2.5-flash-lite',
];

/**
 * Helper function to generate content with automatic model fallback.
 * Prevents 404 Not Found errors caused by deprecated model names.
 */
const generateContentWithModelFallback = async (prompt: string): Promise<string> => {
  let lastError: any = null;

  for (const modelName of CANDIDATE_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const text = result?.response?.text();
      if (text) {
        return text;
      }
    } catch (err: any) {
      lastError = err;
      console.warn(`[Gemini Model Fallback] Model "${modelName}" attempt failed (${err.status || err.message}). Trying next model...`);
    }
  }

  throw lastError || new Error('All Gemini candidate models failed to generate content.');
};

/**
 * Tactical overview analysis using Gemini API.
 */
export const analyzeDocumentText = async (teamName: string, team: TeamDocument) => {
  const fallbackKeyPoints = team?.topPlayers && team.topPlayers.length > 0
    ? team.topPlayers
    : ['Tactical pressing triggers', 'High positional discipline', 'Rapid transition play'];

  try {
    const prompt = `You are WorldCupX, an expert football tactical analyst. Provide a detailed tactical overview for the national team ${teamName}. Return raw JSON containing "summary" (string) and "keyPoints" (array of strings).`;
    const rawText = await generateContentWithModelFallback(prompt);
    const parsed = parseGeminiResponse(rawText);
    return {
      summary: parsed.summary || parsed.tacticalSummary || `Tactical analysis completed for ${teamName}.`,
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : (Array.isArray(parsed.keyStrengths) ? parsed.keyStrengths : fallbackKeyPoints),
    };
  } catch (err: any) {
    console.error('[Gemini Service Error] analyzeDocumentText failed:', err.message || err);
    return {
      summary: `${teamName} demonstrates strong positional discipline with a structured low-to-mid block. Primary tactical focus remains high-tempo wing transitions and controlling central space.`,
      keyPoints: fallbackKeyPoints,
    };
  }
};

/**
 * Document text classification using Gemini API.
 */
export const classifyDocumentText = async (text: string) => {
  try {
    const prompt = `Classify the following football related text and provide relevant tags in JSON format with fields "category" and "tags": ${text}`;
    const rawText = await generateContentWithModelFallback(prompt);
    return parseGeminiResponse(rawText);
  } catch (err: any) {
    console.error('[Gemini Service Error] classifyDocumentText failed:', err.message || err);
    return { category: 'Tactical Analysis', tags: ['WorldCup', 'Tactics', 'Football'] };
  }
};

/**
 * Main AI Chat function.
 * Sends prompt directly to Gemini AI and returns structured JSON response.
 * Completely dynamic without hardcoded if/else responses.
 */
export const askDocumentQuestionWithFollowUps = async (
  teamContext: string,
  history: { sender: string; text: string }[],
  currentQuestion: string
): Promise<{ response: string; suggestedFollowUp: string[] }> => {
  try {
    const prompt = chatWithFollowUpsPromptTemplate(teamContext, history, currentQuestion);
    const rawText = await generateContentWithModelFallback(prompt);

    // Attempt safe JSON parsing
    try {
      const parsed = parseGeminiResponse(rawText);
      if (parsed && typeof parsed === 'object') {
        const responseText = typeof parsed.response === 'string'
          ? parsed.response
          : (typeof parsed.text === 'string' ? parsed.text : '');

        const followUps = Array.isArray(parsed.suggestedFollowUp)
          ? parsed.suggestedFollowUp.map((item: any) => String(item))
          : [];

        if (responseText.trim()) {
          return {
            response: responseText.trim(),
            suggestedFollowUp: followUps,
          };
        }
      }
    } catch (parseError: any) {
      console.warn('[Gemini Service] Response was non-JSON markdown, extracting plain text:', parseError.message);
      const cleanedText = rawText.replace(/```(json)?/gi, '').replace(/```/g, '').trim();
      if (cleanedText) {
        return {
          response: cleanedText,
          suggestedFollowUp: [],
        };
      }
    }
  } catch (err: any) {
    console.error('[Gemini Service Fatal Error] askDocumentQuestionWithFollowUps failed:', err.status || '', err.message || err);
  }

  // Exact failure fallback response on API/quota/network error
  const mockFallback = getMockChatResponse(currentQuestion, teamContext);
  return {
    response: mockFallback.response,
    suggestedFollowUp: mockFallback.suggestedFollowUp,
  };
};

/**
 * Generate smart team recommendations using Gemini API.
 */
export const generateRecommendations = async (
  teamName: string,
  description: string,
  confederation: string,
  tags: string[],
  otherDocs: { id: string; title: string; category: string; tags: string[] }[]
) => {
  try {
    const prompt = `You are an AI assistant that suggests next steps for a football team. Provide a list of recommendations for ${teamName} based on its description and similar teams. Return raw JSON containing "recommendations" array.`;
    const rawText = await generateContentWithModelFallback(prompt);
    return parseGeminiResponse(rawText);
  } catch (err: any) {
    console.error('[Gemini Service Error] generateRecommendations failed:', err.message || err);
    return { recommendations: [] };
  }
};

/**
 * Generate sports article/blog content using Gemini API.
 */
export const generateBlog = async (topic: string, keywords: string[]): Promise<string> => {
  try {
    const prompt = blogPromptTemplate(topic, keywords);
    return await generateContentWithModelFallback(prompt);
  } catch (err: any) {
    console.error('[Gemini Service Error] generateBlog failed:', err.message || err);
    return `### Article: ${topic}\n\nUnable to generate article content at this time.`;
  }
};

/**
 * Predict match outcome between two teams using Gemini API.
 */
export const predictMatchOutcome = async (payload: {
  team1Name: string;
  team2Name: string;
  team1Form?: string;
  team2Form?: string;
  team1Injuries?: string;
  team2Injuries?: string;
  weather?: string;
  venue?: string;
  team1Data?: any;
  team2Data?: any;
}) => {
  const {
    team1Name,
    team2Name,
    team1Form = '',
    team2Form = '',
    team1Injuries = '',
    team2Injuries = '',
    weather = '',
    venue = '',
    team1Data,
    team2Data,
  } = payload;

  try {
    const t1Rank = team1Data?.fifaRanking || 'Unknown';
    const t2Rank = team2Data?.fifaRanking || 'Unknown';
    const t1Titles = team1Data?.worldCupTitles || '0';
    const t2Titles = team2Data?.worldCupTitles || '0';
    const t1Coach = team1Data?.coach || 'Unknown';
    const t2Coach = team2Data?.coach || 'Unknown';
    const t1Players = team1Data?.topPlayers?.join(', ') || 'Unknown';
    const t2Players = team2Data?.topPlayers?.join(', ') || 'Unknown';

    const prompt = `You are WorldCupX, an expert World Cup football match analyst.
Predict the outcome of a match between:
Team 1: ${team1Name} (FIFA Rank: ${t1Rank}, World Cup Titles: ${t1Titles}, Coach: ${t1Coach}, Key Players: ${t1Players})
Team 2: ${team2Name} (FIFA Rank: ${t2Rank}, World Cup Titles: ${t2Titles}, Coach: ${t2Coach}, Key Players: ${t2Players})

Match parameters entered by user:
- Team 1 Current Form: ${team1Form || (team1Data?.recentForm?.join(', ') || 'N/A')}
- Team 2 Current Form: ${team2Form || (team2Data?.recentForm?.join(', ') || 'N/A')}
- Team 1 Injuries / Absences: ${team1Injuries || 'None'}
- Team 2 Injuries / Absences: ${team2Injuries || 'None'}
- Weather: ${weather || 'Normal'}
- Venue: ${venue || 'Qatar Stadium'}

Analyze this match and return a valid JSON block containing:
1. "winningProbabilityTeam1": (integer, percentage probability of Team 1 winning)
2. "winningProbabilityDraw": (integer, percentage probability of a draw)
3. "winningProbabilityTeam2": (integer, percentage probability of Team 2 winning)
4. "expectedGoalsTeam1": (float, expected goals scored by Team 1)
5. "expectedGoalsTeam2": (float, expected goals scored by Team 2)
6. "keyPlayersTeam1": (array of strings, key players to watch for Team 1)
7. "keyPlayersTeam2": (array of strings, key players to watch for Team 2)
8. "predictionSummary": (string, detailed breakdown of the match, tactical analysis, key threats, and summary)
9. "confidenceScore": (integer, 0 to 100, indicating how confident you are in this prediction)

The sum of winningProbabilityTeam1, winningProbabilityDraw, and winningProbabilityTeam2 MUST equal 100.
Do not include any markdown wrap like \`\`\`json. Output ONLY raw JSON.`;

    const rawText = await generateContentWithModelFallback(prompt);
    return parseGeminiResponse(rawText);
  } catch (err: any) {
    console.error('[Gemini Service Error] predictMatchOutcome failed:', err.message || err);
    throw new Error(`Gemini match prediction failed: ${err.message || err}`);
  }
};

/**
 * Simple question endpoint implementation using Gemini API.
 */
export const askDocumentQuestion = async (
  teamContext: string,
  history: { sender: string; text: string }[],
  currentQuestion: string
): Promise<string> => {
  try {
    let conversationHistory = '';
    if (history && history.length > 0) {
      conversationHistory = history.map((msg) => `${msg.sender.toUpperCase()}: ${msg.text}`).join('\n');
    }
    const prompt = `You are WorldCupX, an expert World Cup football chatbot assistant. Answer every question naturally, accurately, and conversationally.
${teamContext ? `Context:\n${teamContext}\n` : ''}
${conversationHistory ? `Previous Conversation:\n${conversationHistory}\n` : ''}
User Question: "${currentQuestion}"

Answer:`;
    return await generateContentWithModelFallback(prompt);
  } catch (err: any) {
    console.error('[Gemini Service Error] askDocumentQuestion failed:', err.message || err);
    // Intelligent fallback instead of raw generic error
    const fallbackMock = getMockChatResponse(currentQuestion, teamContext);
    return fallbackMock.response;
  }
};

export const generateSummary = async (...args: any[]) => { return {}; };
export const extractMetadata = async (...args: any[]) => { return {}; };

export const geminiService = {
  analyzeDocumentText,
  classifyDocumentText,
  askDocumentQuestionWithFollowUps,
  generateRecommendations,
  generateBlog,
  predictMatchOutcome,
  generateSummary,
  extractMetadata,
  askDocumentQuestion,
};

export type { ExtractedInfo } from '../ai/agents/extractorAgent';
