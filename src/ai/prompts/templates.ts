/**
 * Advanced Prompt Templates for WorldMind AI Match Predictions, Tactical Analysis, and Chatbot.
 */

export const predictionPromptTemplate = (
  team1: string,
  team2: string,
  t1Data: any,
  t2Data: any,
  inputs: any
): string => {
  return `You are WorldCupX, an expert FIFA World Cup analytics system.
Provide an in-depth tactical match prediction between:
- Team 1: ${team1} (Rank: ${t1Data.fifaRanking}, Coach: ${t1Data.coach}, Titles: ${t1Data.worldCupTitles}, Key Players: ${t1Data.topPlayers.join(', ')})
- Team 2: ${team2} (Rank: ${t2Data.fifaRanking}, Coach: ${t2Data.coach}, Titles: ${t2Data.worldCupTitles}, Key Players: ${t2Data.topPlayers.join(', ')})

User Match Factors:
- Team 1 Form: ${inputs.team1Form || t1Data.recentForm.join(', ')}
- Team 2 Form: ${inputs.team2Form || t2Data.recentForm.join(', ')}
- Team 1 Injury Report: ${inputs.team1Injuries || 'None reported'}
- Team 2 Injury Report: ${inputs.team2Injuries || 'None reported'}
- Weather Forecast: ${inputs.weather || 'Dry and clear'}
- Venue / Pitch Conditions: ${inputs.venue || 'Neutral FIFA World Cup Stadium'}

Perform a simulation considering these factors and return a valid JSON object matching this schema. Output ONLY raw JSON:
{
  "winningProbabilityTeam1": 45,
  "winningProbabilityDraw": 25,
  "winningProbabilityTeam2": 30,
  "expectedGoalsTeam1": 1.8,
  "expectedGoalsTeam2": 1.2,
  "keyPlayersTeam1": ["Player Name 1", "Player Name 2"],
  "keyPlayersTeam2": ["Player Name 3", "Player Name 4"],
  "predictionSummary": "A detailed 4-sentence overview of tactical setups, keys to victory, defensive matchups, and why the probability falls this way.",
  "confidenceScore": 85
}
`;
};

export const chatPromptTemplate = (
  teamContext: string,
  history: { sender: string; text: string }[],
  currentQuestion: string
): string => {
  let conversationHistory = '';
  if (history.length > 0) {
    conversationHistory = history
      .map((msg) => `${msg.sender.toUpperCase()}: ${msg.text}`)
      .join('\n');
  }

  return `You are WorldMind AI, a helpful FIFA World Cup chatbot assistant.
Use the following team context if the user is asking about a specific national team:
\"\"\"
${teamContext}
\"\"\"

${conversationHistory ? `Conversation History:\n${conversationHistory}\n` : ''}
User's Question: "${currentQuestion}"

Answer in a clear, friendly, and analytical way. If the user asks general football questions (like the offside rule, comparing Messi vs Ronaldo, midfield strength, etc.), answer them using your rich football database. Keep it concise.
Answer:`;
};

export const chatWithFollowUpsPromptTemplate = (
  teamContext: string,
  history: { sender: string; text: string }[],
  currentQuestion: string
): string => {
  let conversationHistory = '';
  if (history && history.length > 0) {
    conversationHistory = history
      .map((msg) => `${msg.sender.toUpperCase()}: ${msg.text}`)
      .join('\n');
  }

  return `You are WorldMind AI, an expert football assistant. Answer every user question naturally, accurately, and conversationally. Use the provided team context and previous conversation when relevant. Never invent facts. If you don't know something, say so. Always return ONLY valid JSON with 'response' and 'suggestedFollowUp'. Do not return markdown.

Team Context:
\"\"\"
${teamContext || 'General football knowledge.'}
\"\"\"

${conversationHistory ? `Previous Conversation:\n${conversationHistory}\n` : ''}
User Question: "${currentQuestion}"

Return raw JSON matching this schema:
{
  "response": "Your natural, accurate, and conversational answer to the question.",
  "suggestedFollowUp": [
    "Relevant follow-up question 1",
    "Relevant follow-up question 2",
    "Relevant follow-up question 3"
  ]
}

Output ONLY valid JSON. Do not wrap in markdown \`\`\`json code blocks.`;
};

export const tacticalAnalysisPromptTemplate = (teamName: string, teamData: any): string => {
  return `You are WorldMind AI, a master football tactical analyst.
Generate a tactical overview for the ${teamName} national football team.
Team stats:
- Coach: ${teamData.coach}
- Rank: ${teamData.fifaRanking}
- Titles: ${teamData.worldCupTitles}
- Form: ${teamData.recentForm.join(', ')}
- Top Players: ${teamData.topPlayers.join(', ')}

Analyze their:
1. Offensive setup (attacking shape, key creative triggers).
2. Defensive structure (pressing intensity, rest defense, weakness on counter).
3. Predicted tactical layout for the upcoming tournament.

Keep it detailed, analytical, and professional. Format with headers and bullet points.`;
};

export const blogPromptTemplate = (topic: string, keywords: string[]): string => {
  return `You are WorldMind AI, a premium sports journalist.
Write an engaging, insightful football article about:
"${topic}"
Include keywords: ${keywords.join(', ')}

Structure the article with:
1. An eye-catching title.
2. A brief intro.
3. Subsections exploring tactical trends, squad histories, or historical rivalries.
4. A concluding paragraph summarizing predictions or implications.

Make it feel highly professional, informative, and around 400-500 words.`;
};

export const recommendationPromptTemplate = (
  favoriteTeams: string[],
  recentPredictions: string[],
  allTeams: { id: string; name: string; confederation: string; ranking: number }[]
): string => {
  return `You are WorldMind AI, a personalized smart recommendation engine for football fans.
Analyze the user's preferences:
- Favorite Teams: ${JSON.stringify(favoriteTeams)}
- Recent Match Predictions run by user: ${JSON.stringify(recentPredictions)}

Available Teams database:
${JSON.stringify(allTeams)}

Generate a valid JSON object suggesting:
1. "recommendedTeams": array of up to 3 objects from Available Teams.
   - "teamId": team ID string
   - "name": team name
   - "reason": clear personal reasoning why they would enjoy tracking this team.
2. "recommendedPlayers": array of 3 players they should follow based on their favorites.
   - "name": player name
   - "team": national team name
   - "reason": why this player matches their preference.
3. "underdogTeams": array of 2 lower-ranked teams (underdogs) they might find interesting.
   - "teamId": team ID
   - "name": team name
   - "reason": what makes this underdog exciting to follow.
4. "recommendedMatches": array of 2 potential match matchups they should simulate/predict.
   - "matchName": e.g., "Argentina vs France"
   - "reason": context (historical rivalry, tactical contrast, etc.)

Output ONLY raw JSON matching this schema:
{
  "recommendedTeams": [
    { "teamId": "string", "name": "string", "reason": "string" }
  ],
  "recommendedPlayers": [
    { "name": "string", "team": "string", "reason": "string" }
  ],
  "underdogTeams": [
    { "teamId": "string", "name": "string", "reason": "string" }
  ],
  "recommendedMatches": [
    { "matchName": "string", "reason": "string" }
  ]
}

Do not include any wrapping markdown like \`\`\`json. Output ONLY raw JSON.`;
};

export const summaryPromptTemplate = (text: string): string => {
  return `You are WorldMind AI, an expert World Cup summary agent.
Analyze the following football squad details or context:
"""
${text.slice(0, 40000)}
"""

Provide:
1. A concise, professional tactical overview (3-4 sentences max).
2. Key strengths and tactical takeaways as a bulleted list (5 items max).

Format your response exactly like this:
OVERVIEW:
[Overview paragraph]

KEY TAKEAWAYS:
- [Takeaway 1]
- [Takeaway 2]
- [Takeaway 3]
- [Takeaway 4]
- [Takeaway 5]
`;
};

