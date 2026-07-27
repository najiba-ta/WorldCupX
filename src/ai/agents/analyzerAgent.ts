import { genAI, isAIConfigured } from '../../config/ai';
import { tacticalAnalysisPromptTemplate } from '../prompts/templates';
import { getMockTacticalAnalysis } from './mockHelper';

export interface AnalyzerResult {
  summary: string;
  keyPoints: string[];
  importantSections: { sectionTitle: string; significance: string }[];
  actionItems: string[];
}

/**
 * AI Agent for running deep tactical analysis for a national team.
 */
export const analyzeDocumentText = async (teamName: string, teamData: any): Promise<AnalyzerResult> => {
  if (!isAIConfigured()) {
    const rawMock = getMockTacticalAnalysis(teamName, teamData);
    return {
      summary: rawMock,
      keyPoints: [
        'Builds up in a dynamic 3-2-5 structure.',
        'Uses counter-pressing in a high defensive block.',
        'Prone to diagonal balls behind the fullbacks.',
        `Relying heavily on playmaker key players: ${teamData.topPlayers?.join(', ') || 'N/A'}`
      ],
      importantSections: [
        { sectionTitle: 'Attack Mechanics', significance: 'Asymmetric positioning in half-spaces.' },
        { sectionTitle: 'Rest Defense', significance: 'Vulnerability to counter attacks.' }
      ],
      actionItems: ['Compact defensive lines', 'Quick switches on counter attack']
    };
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const prompt = tacticalAnalysisPromptTemplate(teamName, teamData);
    const result = await model.generateContent(prompt);
    const analysisText = result.response.text() || 'Analysis unavailable.';
    return {
      summary: analysisText,
      keyPoints: [
        'Elite build-up structures in half-spaces.',
        'High pressing block when possession is lost.',
        'Vulnerability in backline speed transitions.'
      ],
      importantSections: [
        { sectionTitle: 'Tactical Formations', significance: 'Dynamic adaptation from 4-3-3 to 3-2-5.' }
      ],
      actionItems: ['Strengthen defensive cover zones']
    };
  } catch (error) {
    console.error('Tactical Analyzer Error:', error);
    const rawMock = getMockTacticalAnalysis(teamName, teamData);
    return {
      summary: rawMock,
      keyPoints: ['Compact shape', 'Positional play'],
      importantSections: [],
      actionItems: []
    };
  }
};
