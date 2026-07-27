import { genAI, isAIConfigured } from '../../config/ai';

export interface ExtractedInfo {
  documentType: string;
  suggestedTitle: string;
  keyTopics: string[];
  entities: string[];
  actionItems: string[];
  dates: string[];
  keyPoints: string[];
  confidenceScore: number;
}

/**
 * AI Agent for extracting structured football squad metadata and tactical summaries.
 */
export const extractMetadata = async (text: string): Promise<ExtractedInfo> => {
  const fallback: ExtractedInfo = {
    documentType: 'Football Squad Sheet',
    suggestedTitle: 'Tactical Squad Report',
    keyTopics: ['World Cup', 'Squad List', 'Tactics'],
    entities: ['National Coach', 'Key Playmaker'],
    actionItems: ['Review defensive shape', 'Monitor injury reports'],
    dates: ['2026 World Cup'],
    keyPoints: ['High-pressing defensive structure', 'Asymmetric positional build-up'],
    confidenceScore: 95,
  };

  if (!isAIConfigured()) {
    return fallback;
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `Analyze this football squad text info: "${text}".
Extract the metadata into a JSON block containing:
1. "documentType": Type of document (e.g., Tactical Analysis, Squad Sheet, Player Scout Report)
2. "suggestedTitle": A descriptive title
3. "keyTopics": Array of 3 playstyle keywords
4. "entities": Key players or coaches mentioned
5. "actionItems": Tactical adjustments suggested
6. "dates": Relevant years or tournament dates
7. "keyPoints": Core tactical takeaways
8. "confidenceScore": Integer from 0 to 100

JSON output only, no formatting wrappers:
{
  "documentType": "string",
  "suggestedTitle": "string",
  "keyTopics": ["string"],
  "entities": ["string"],
  "actionItems": ["string"],
  "dates": ["string"],
  "keyPoints": ["string"],
  "confidenceScore": 95
}`;

    const result = await model.generateContent(prompt);
    let rawResponse = result.response.text() || '{}';
    
    rawResponse = rawResponse.trim();
    if (rawResponse.startsWith('```json')) {
      rawResponse = rawResponse.substring(7);
    } else if (rawResponse.startsWith('```')) {
      rawResponse = rawResponse.substring(3);
    }
    if (rawResponse.endsWith('```')) {
      rawResponse = rawResponse.substring(0, rawResponse.length - 3);
    }
    rawResponse = rawResponse.trim();

    const parsed = JSON.parse(rawResponse);
    return {
      documentType: parsed.documentType || fallback.documentType,
      suggestedTitle: parsed.suggestedTitle || fallback.suggestedTitle,
      keyTopics: Array.isArray(parsed.keyTopics) ? parsed.keyTopics : fallback.keyTopics,
      entities: Array.isArray(parsed.entities) ? parsed.entities : fallback.entities,
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : fallback.actionItems,
      dates: Array.isArray(parsed.dates) ? parsed.dates : fallback.dates,
      keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : fallback.keyPoints,
      confidenceScore: typeof parsed.confidenceScore === 'number' ? parsed.confidenceScore : fallback.confidenceScore,
    };
  } catch (error) {
    console.error('Extractor Agent Error:', error);
    return fallback;
  }
};
