import { genAI, isAIConfigured } from '../../config/ai';
import { summaryPromptTemplate } from '../prompts/templates';

/**
 * AI Agent for generating summaries of national teams.
 */
export const generateSummary = async (text: string): Promise<string> => {
  const fallback = `OVERVIEW:
This national football team possesses a rich legacy in the FIFA World Cup. Driven by tactical discipline and outstanding player abilities, they represent a significant threat to any opponent.

KEY TAKEAWAYS:
- Well-organized defensive rest structures.
- Progressive possession patterns.
- High offensive output in half-spaces.`;

  if (!isAIConfigured()) {
    return fallback;
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = summaryPromptTemplate(text);
    const result = await model.generateContent(prompt);
    return result.response.text() || 'No summary generated.';
  } catch (error: any) {
    console.error('Summary Agent Error:', error);
    return fallback;
  }
};
