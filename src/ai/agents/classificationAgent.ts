import { genAI, isAIConfigured } from '../../config/ai';

export interface ClassificationResult {
  category: string;
  tags: string[];
  suggestedTitle: string;
}

/**
 * AI Agent for classifying team profiles, confederations, and playstyle tags.
 */
export const classifyDocumentText = async (text: string): Promise<ClassificationResult> => {
  const t = (text || '').toLowerCase();
  
  let category = 'UEFA';
  let tags = ['Balanced', 'Tactical', 'Possession'];
  let suggestedTitle = 'European Contenders';

  if (t.includes('argentina') || t.includes('brazil') || t.includes('conmebol') || t.includes('copa') || t.includes('messi') || t.includes('neymar')) {
    category = 'CONMEBOL';
    tags = ['Creative', 'High Press', 'Title Contenders', 'Aggressive'];
    suggestedTitle = 'South American Giants';
  } else if (t.includes('morocco') || t.includes('caf') || t.includes('africa') || t.includes('hakimi')) {
    category = 'CAF';
    tags = ['Compact', 'Counter-Attack', 'Underdog', 'Resilient'];
    suggestedTitle = 'Atlas Lions Wildcard';
  } else if (t.includes('spain') || t.includes('yamal') || t.includes('tiki')) {
    category = 'UEFA';
    tags = ['Tiki-Taka', 'Possession', 'Technical', 'High Block'];
    suggestedTitle = 'La Roja Possession Masterclass';
  }

  if (!isAIConfigured()) {
    return { category, tags, suggestedTitle };
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `Classify this football squad text info: "${text}".
Return raw JSON containing:
1. "category": Confederation (UEFA, CONMEBOL, CAF, AFC, CONCACAF, OFC)
2. "tags": Array of 3 tactical tags (e.g. Tiki-Taka, Direct, Defensive Low-Block, High Press)
3. "suggestedTitle": A descriptive title for their squad profile.

JSON Output Only, no formatting wrappers:
{
  "category": "string",
  "tags": ["string"],
  "suggestedTitle": "string"
}`;

    const result = await model.generateContent(prompt);
    let raw = result.response.text() || '{}';

    raw = raw.trim();
    if (raw.startsWith('```json')) raw = raw.substring(7);
    else if (raw.startsWith('```')) raw = raw.substring(3);
    if (raw.endsWith('```')) raw = raw.substring(0, raw.length - 3);
    raw = raw.trim();

    const parsed = JSON.parse(raw);
    return {
      category: parsed.category || category,
      tags: Array.isArray(parsed.tags) ? parsed.tags : tags,
      suggestedTitle: parsed.suggestedTitle || suggestedTitle,
    };
  } catch (error) {
    console.error('Classification Agent Error:', error);
    return { category, tags, suggestedTitle };
  }
};
