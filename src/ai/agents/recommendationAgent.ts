import { genAI, isAIConfigured } from '../../config/ai';

export interface RecommendationResult {
  relatedDocuments: { id: string; title: string; reason: string }[];
  learningResources: { title: string; description: string }[];
  nextActions: { action: string; priority: string; reason: string }[];
}

/**
 * Recommends related teams, matches, and coaching resources.
 */
export const generateRecommendations = async (
  teamName: string,
  teamSummary: string,
  confederation: string,
  tags: string[],
  otherDocs: { id: string; title: string; category: string; tags: string[] }[]
): Promise<RecommendationResult> => {
  const related = otherDocs
    .filter((d) => d.category === confederation)
    .slice(0, 2)
    .map((d) => ({
      id: d.id,
      title: d.title,
      reason: `Shares matching confederation '${confederation}' with this squad.`
    }));

  const fallback: RecommendationResult = {
    relatedDocuments: related,
    learningResources: [
      { title: `${confederation} Tactical Trends Guide`, description: `Review modern tactical adaptations and setups in ${confederation} tournaments.` },
      { title: `Analyzing ${teamName} Key Players`, description: `Study stats, positional grids, and match influence charts.` }
    ],
    nextActions: [
      { action: 'Review tactical layout report', priority: 'High', reason: 'Review high-pressing shapes and rest defense zones.' },
      { action: 'Simulate next match prediction', priority: 'Medium', reason: 'Check winning probabilities against upcoming rivals.' }
    ]
  };

  if (!isAIConfigured()) {
    return fallback;
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = `You are WorldMind AI, a tactical team recommender.
Active Team: "${teamName}" (${confederation}, summary: "${teamSummary}", tags: ${JSON.stringify(tags)})
Other database teams:
${JSON.stringify(otherDocs)}

Return a JSON block containing:
1. "relatedDocuments": Array of related teams. Each: { "id": "id string", "title": "name", "reason": "why" }
2. "learningResources": Array of tactical guides to read. Each: { "title": "title", "description": "desc" }
3. "nextActions": Array of analytical tasks. Each: { "action": "task", "priority": "High"|"Medium", "reason": "why" }

JSON output only, no wrappers:
{
  "relatedDocuments": [
    { "id": "string", "title": "string", "reason": "string" }
  ],
  "learningResources": [
    { "title": "string", "description": "string" }
  ],
  "nextActions": [
    { "action": "string", "priority": "string", "reason": "string" }
  ]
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
      relatedDocuments: Array.isArray(parsed.relatedDocuments) ? parsed.relatedDocuments : fallback.relatedDocuments,
      learningResources: Array.isArray(parsed.learningResources) ? parsed.learningResources : fallback.learningResources,
      nextActions: Array.isArray(parsed.nextActions) ? parsed.nextActions : fallback.nextActions,
    };
  } catch (error) {
    console.error('Recommendation Agent Error:', error);
    return fallback;
  }
};
