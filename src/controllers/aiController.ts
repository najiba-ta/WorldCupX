import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import Team from '../models/Team';
import { geminiService } from '../services/geminiService';
import { genAI, isAIConfigured } from '../config/ai';
import { blogPromptTemplate } from '../ai/prompts/templates';

/**
 * Controller for handling WorldCup AI operations.
 */

/**
 * POST /ai/analyze
 * Team Tactical Analyzer. Returns tactical summaries, key playstyle points, etc.
 */
export const analyzeDocument = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { teamId } = req.body;
    if (!teamId) {
      res.status(400).json({ error: 'teamId is required' });
      return;
    }

    const team = await Team.findById(teamId);
    if (!team) {
      res.status(404).json({ error: 'Team not found' });
      return;
    }

    const analysis = await geminiService.analyzeDocumentText(team.name, team);
    res.status(200).json({ teamId, analysis });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /ai/classify
 * Team Classification. Tag suggestions and confederation checks.
 */
export const classifyDocument = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { teamId } = req.body;
    if (!teamId) {
      res.status(400).json({ error: 'teamId is required' });
      return;
    }

    const team = await Team.findById(teamId);
    if (!team) {
      res.status(404).json({ error: 'Team not found' });
      return;
    }

    // Classify using description and top players
    const classification = await geminiService.classifyDocumentText(
      `${team.name} ${team.description} ${team.topPlayers.join(' ')}`
    );
    res.status(200).json({ teamId, classification });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /ai/chat
 * General or contextual chat.
 */
export const chatWithAgent = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { teamId, text, question, currentQuestion, history, teamContext: customTeamContext } = req.body;
    const userQuery = text || question || currentQuestion;

    if (!userQuery) {
      res.status(400).json({ error: 'text or question field is required.' });
      return;
    }

    let teamContext = customTeamContext || 'General FIFA World Cup and football conversation.';
    if (teamId) {
      const team = await Team.findById(teamId);
      if (team) {
        teamContext = `Active Team context: Name: ${team.name}, Coach: ${team.coach}, Confederation: ${team.confederation}, FIFA Rank: ${team.fifaRanking}, Titles: ${team.worldCupTitles}, Key Players: ${team.topPlayers.join(', ')}.`;
      }
    }

    const result = await geminiService.askDocumentQuestionWithFollowUps(
      teamContext,
      history || [],
      userQuery
    );

    res.status(200).json({ teamId, response: result.response, suggestedFollowUp: result.suggestedFollowUp });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /ai/recommend
 * Retrieve personalized recommendations for teams and players.
 */
export const recommendNextSteps = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { teamId } = req.body;
    if (!teamId) {
      res.status(400).json({ error: 'teamId is required' });
      return;
    }

    const team = await Team.findById(teamId);
    if (!team) {
      res.status(404).json({ error: 'Team not found' });
      return;
    }

    const allTeamsRaw = await Team.find({ _id: { $ne: team._id } }).select('name confederation fifaRanking');
    const otherDocs = allTeamsRaw.map((t) => ({
      id: t._id.toString(),
      title: t.name,
      category: t.confederation,
      tags: [t.confederation, `Rank ${t.fifaRanking}`],
    }));

    const recommendations = await geminiService.generateRecommendations(
      team.name,
      team.description || '',
      team.confederation,
      [`Rank ${team.fifaRanking}`, `Titles ${team.worldCupTitles}`],
      otherDocs
    );

    res.status(200).json({ teamId, recommendations });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /ai/generate-blog
 * Generates an article using the blog Prompt Template.
 */
export const generateBlogArticle = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const { topic, keywords = [] } = req.body;
    if (!topic) {
      res.status(400).json({ error: 'topic is a required field' });
      return;
    }

    let articleText = '';
    if (!isAIConfigured()) {
      articleText = `### The Evolution of Tactical Innovation: ${topic}

In modern football, tactical adaptability has become the defining characteristic of elite teams. This article reviews how clubs and national teams shape playstyles to optimize defensive transition.

#### Key Highlights
- **Attacking Shape:** Deploying five players in the front line to stretch deep blocks.
- **Counter-Pressing:** Regaining control inside a critical 6-second window.
- **Rest Defense:** Keeping three defenders and two midfielders back to handle breakaways.

This shows that football tactical innovations are moving towards high spatial coverage, leaving traditional positions obsolete.`;
    } else {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const prompt = blogPromptTemplate(topic, keywords);
      const result = await model.generateContent(prompt);
      articleText = result.response.text() || 'No article content was generated.';
    }

    res.status(200).json({ success: true, topic, content: articleText });
  } catch (error) {
    next(error);
  }
};
