import { genAI, isAIConfigured, parseGeminiResponse, getGenerativeModelWithFallback } from '../../config/ai';
import { chatPromptTemplate, chatWithFollowUpsPromptTemplate } from '../prompts/templates';
import { getMockChatResponse } from './mockHelper';

export interface ChatAgentResult {
  response: string;
  suggestedFollowUp: string[];
}

/**
 * AI Agent for handling contextual QA conversations about football/teams.
 * Returns raw string response.
 */
export const askDocumentQuestion = async (
  teamContext: string,
  history: { sender: string; text: string }[],
  currentQuestion: string
): Promise<string> => {
  if (!isAIConfigured()) {
    const mock = getMockChatResponse(currentQuestion, teamContext);
    return mock.response;
  }

  try {
    const model = getGenerativeModelWithFallback('gemini-flash-latest');
    const prompt = chatPromptTemplate(teamContext, history, currentQuestion);
    const result = await model.generateContent(prompt);
    return result.response.text() || 'I was unable to formulate an answer.';
  } catch (error: any) {
    console.error('Chat Agent Error:', error);
    throw new Error(`Gemini Chat Assistant failed: ${error.message || error}`);
  }
};

/**
 * AI Chat Assistant Agent (with suggested follow-up questions).
 * Returns structured JSON containing the grounded answer and 3 follow-up questions.
 */
export const askDocumentQuestionWithFollowUps = async (
  teamContext: string,
  history: { sender: string; text: string }[],
  currentQuestion: string
): Promise<ChatAgentResult> => {
  if (!isAIConfigured()) {
    return getMockChatResponse(currentQuestion, teamContext);
  }

  const fallback: ChatAgentResult = {
    response: 'Unable to formulate an answer.',
    suggestedFollowUp: [
      'Compare Messi vs Ronaldo.',
      'Explain the Offside rule simply.',
      'Who has a better midfield right now?'
    ]
  };

  try {
    const model = getGenerativeModelWithFallback('gemini-1.5-flash');
    const prompt = chatWithFollowUpsPromptTemplate(teamContext, history, currentQuestion);
    const result = await model.generateContent(prompt);
    const raw = result.response.text() || '{}';
    const parsed = parseGeminiResponse(raw);
    return {
      response: parsed.response || fallback.response,
      suggestedFollowUp: Array.isArray(parsed.suggestedFollowUp) ? parsed.suggestedFollowUp : fallback.suggestedFollowUp,
    };
  } catch (error: any) {
    console.error('Chat Agent with FollowUps Error:', error);
    throw new Error(`Gemini Chat with FollowUps failed: ${error.message || error}`);
  }
};
