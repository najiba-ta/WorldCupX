export interface MockPrediction {
  winningProbabilityTeam1: number;
  winningProbabilityDraw: number;
  winningProbabilityTeam2: number;
  expectedGoalsTeam1: number;
  expectedGoalsTeam2: number;
  keyPlayersTeam1: string[];
  keyPlayersTeam2: string[];
  predictionSummary: string;
  confidenceScore: number;
}

export interface MockRecommendation {
  recommendedTeams: { teamId: string; name: string; reason: string }[];
  recommendedPlayers: { name: string; team: string; reason: string }[];
  underdogTeams: { teamId: string; name: string; reason: string }[];
  recommendedMatches: { matchName: string; reason: string }[];
}

export const getMockPrediction = (team1: string, team2: string): MockPrediction => {
  const p1 = 45;
  const pDraw = 25;
  const p2 = 30;
  return {
    winningProbabilityTeam1: p1,
    winningProbabilityDraw: pDraw,
    winningProbabilityTeam2: p2,
    expectedGoalsTeam1: 2.1,
    expectedGoalsTeam2: 1.4,
    keyPlayersTeam1: ['Messi', 'Lautaro Martínez'],
    keyPlayersTeam2: ['Mbappé', 'Griezmann'],
    predictionSummary: `This simulated matchup between ${team1} and ${team2} represents a clash of distinct tactical styles. ${team1} will rely on their low block and high pressing triggers, whereas ${team2} will look to hit on counter-attacks using their explosive wingers. Expect a close contest with a high probability of both teams scoring.`,
    confidenceScore: 88,
  };
};

export const getMockTacticalAnalysis = (teamName: string, teamData: any): string => {
  return `### WorldMind Tactical Diagnostics: ${teamName}

#### 1. Attack Mechanics & Spatial Triggers
Under coach ${teamData.coach || 'N/A'}, ${teamName} utilizes an asymmetric positional shape during build-up, transitioning from a basic defensive structure to a dynamic 3-2-5 structure. Key players like ${teamData.topPlayers?.join(', ') || 'N/A'} drive ball progression in the half-spaces.

#### 2. Defensive Counter-Press & Rest Defense
When possession is lost, the squad employs a rapid 6-second counter-pressing window to regain control. The defensive block operates in a mid-to-high block, relying heavily on offside traps. However, vulnerabilities persist against direct diagonal balls switching play to opposing wingers.

#### 3. Verdict
With a current FIFA rank of ${teamData.fifaRanking} and ${teamData.worldCupTitles} World Cup title(s), their structural cohesion remains elite, placing them as strong contenders in the tournament.`;
};

export const getMockRecommendations = (favTeams: string[], allTeams: any[]): MockRecommendation => {
  return {
    recommendedTeams: allTeams.slice(0, 2).map(t => ({
      teamId: t._id || t.id || 'mock_id',
      name: t.name,
      reason: `Based on your interest in ${favTeams[0] || 'elite teams'}, ${t.name} offers a similarly high-octane positional style with a deep squad.`
    })),
    recommendedPlayers: [
      { name: 'Jude Bellingham', team: 'England', reason: 'High box-to-box intensity matching your preference for physical playmakers.' },
      { name: 'Lamine Yamal', team: 'Spain', reason: 'Sensational teenage winger creating dynamic 1v1 chances.' }
    ],
    underdogTeams: allTeams.slice(-2).map(t => ({
      teamId: t._id || t.id || 'mock_id',
      name: t.name,
      reason: `${t.name} (Rank ${t.fifaRanking}) is a tactical wildcard displaying compact defensive solidity.`
    })),
    recommendedMatches: [
      { matchName: 'Argentina vs France', reason: 'A rematch of the epic 2022 World Cup Final featuring contrasting squad dynamics.' }
    ]
  };
};

export const getMockChatResponse = (currentQuestion: string, teamContext: string = ''): { response: string; suggestedFollowUp: string[] } => {
  const q = currentQuestion.toLowerCase();
  
  if (q.includes('offside')) {
    return {
      response: `The offside rule states that a player is in an offside position if they are in the opponent's half of the pitch and closer to the opponent's goal line than both the ball and the second-last opponent (usually the last outfield defender), at the exact moment the ball is passed to them. Being in an offside position is not an offense in itself; they must actively interfere with play to be penalized.`,
      suggestedFollowUp: [
        'How does VAR check offsides?',
        'Can a player be offside from a throw-in?',
        'Explain the passive offside rule.'
      ]
    };
  }

  if (q.includes('messi') && q.includes('ronaldo')) {
    return {
      response: `Lionel Messi and Cristiano Ronaldo represent the greatest individual rivalry in football history. Messi is a creative playmaker, possessing unmatched dribbling, vision, and passing range, primarily operating as a number 10 or winger. Ronaldo is a phenomenal goalscoring machine, boasting athletic dominance, aerial strength, and lethal finishing, transforming from a winger to a clinical center-forward. Messi holds more Ballon d'Or awards (8 vs 5) and has won the FIFA World Cup (2022), while Ronaldo has more Champions League titles (5 vs 4) and is the all-time top goalscorer in international football.`,
      suggestedFollowUp: [
        'Who has more international goals?',
        'Compare their Champions League records.',
        'Which club has Messi played for?'
      ]
    };
  }

  if (q.includes('midfield')) {
    return {
      response: `Currently, Spain (featuring Rodri and Pedri) and Argentina (featuring Mac Allister, Enzo Fernández, and De Paul) possess the most balanced and press-resistant midfields in international football. Spain excels at spatial control and quick circulation, whereas Argentina offers superior defensive work rate and transitional flexibility.`,
      suggestedFollowUp: [
        'Who is Spain\'s current defensive midfielder?',
        'Analyze Argentina\'s midfield transition structure.',
        'List top young midfielders in the World Cup.'
      ]
    };
  }

  return {
    response: `As WorldCupX Football Assistant, I can analyze teams, players, tactics, and World Cup history. Regarding "${currentQuestion}", here is an analytical overview: The FIFA World Cup features high positional tactics, dynamic pressing blocks, and world-class playmakers. Feel free to ask specific questions about any squad, match prediction, or player comparison!`,
    suggestedFollowUp: [
      'Who is the favorite for the 2026 World Cup?',
      'Explain the Offside rule simply.',
      'Compare Messi vs Ronaldo.'
    ]
  };
};
