import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import Team from '../models/Team';
import Conversation from '../models/Conversation';
import { geminiService } from '../services/geminiService';
import { isAIConfigured, getGenerativeModelWithFallback } from '../config/ai';

/**
 * Send a user message and generate a grounded AI response for the football assistant.
 */
export const sendMessage = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawUserId = req.user?.userId || 'guest_user';
    const { teamId, text, conversationId } = req.body;

    if (!text) {
      res.status(400).json({ error: 'Message text is required' });
      return;
    }

    // 1. If teamId is provided, verify team exists
    let team = null;
    if (teamId) {
      team = await Team.findById(teamId);
    }

    // 2. Fetch or create a conversation context
    let conversation;
    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId, userId: rawUserId });
    } else {
      const query: any = { userId: rawUserId };
      if (teamId) {
        query.teamId = teamId;
      } else {
        query.teamId = { $exists: false };
      }
      
      conversation = await Conversation.findOne(query);
      if (!conversation) {
        conversation = new Conversation({
          userId: rawUserId,
          teamId: teamId || undefined,
          title: team ? `Tactics chat: ${team.name}` : `WorldMind Football AI Chat`,
          messages: [],
        });
        await conversation.save();
      }
    }

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    // 3. Get recent conversation history (last 15 messages)
    const rawHistory = conversation.messages.slice(-15);
    const formattedHistory = rawHistory.map((m: any) => ({
      sender: m.sender,
      text: m.text,
    }));

    // 4. Invoke Football Chat Assistant Agent
    const teamContext = team ? `
Team: ${team.name}
Confederation: ${team.confederation}
FIFA Rank: ${team.fifaRanking}
Coach: ${team.coach}
Recent Form: ${team.recentForm.join(', ')}
Top Players: ${team.topPlayers.join(', ')}
Description: ${team.description}
Achievements: ${team.achievements.join(', ')}
` : '';

    const aiResponseText = await geminiService.askDocumentQuestion(
      teamContext || 'General World Cup football database and statistics.',
      formattedHistory,
      text
    );

    // 5. Save user & AI messages directly in the conversation array
    conversation.messages.push({
      sender: 'user',
      text: text,
    } as any);
    
    conversation.messages.push({
      sender: 'ai',
      text: aiResponseText,
    } as any);

    await conversation.save();

    const userMessage = conversation.messages[conversation.messages.length - 2];
    const aiMessage = conversation.messages[conversation.messages.length - 1];

    res.status(201).json({
      conversationId: conversation._id,
      userMessage: {
        id: (userMessage as any)?._id,
        sender: userMessage?.sender,
        text: userMessage?.text,
        createdAt: (userMessage as any)?.createdAt || new Date(),
      },
      aiMessage: {
        id: (aiMessage as any)?._id,
        sender: aiMessage?.sender,
        text: aiMessage?.text,
        createdAt: (aiMessage as any)?.createdAt || new Date(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List all conversations.
 */
export const getConversations = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawUserId = req.user?.userId || 'guest_user';
    const { teamId } = req.query;
    const filter: any = { userId: rawUserId };
    if (teamId) {
      filter.teamId = teamId;
    }

    const conversations = await Conversation.find(filter).sort({ updatedAt: -1 });

    res.status(200).json({
      conversations: conversations.map((c) => ({
        id: c._id,
        teamId: c.teamId,
        title: c.title,
        updatedAt: c.updatedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get messages inside an embedded conversation document.
 */
export const getMessages = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawUserId = req.user?.userId || 'guest_user';
    const conversation = await Conversation.findOne({
      _id: req.params.conversationId,
      userId: rawUserId,
    });

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    res.status(200).json({
      messages: conversation.messages.map((m: any) => ({
        id: m._id,
        sender: m.sender,
        text: m.text,
        createdAt: m.createdAt || new Date(),
      })),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Send a user message and stream a grounded response.
 */
export const sendMessageStream = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawUserId = req.user?.userId || 'guest_user';
    const { teamId, text, conversationId } = req.body;

    if (!text) {
      res.status(400).json({ error: 'Message text is required' });
      return;
    }

    let team = null;
    if (teamId) {
      team = await Team.findById(teamId);
    }

    let conversation;
    if (conversationId) {
      conversation = await Conversation.findOne({ _id: conversationId, userId: rawUserId });
    } else {
      const query: any = { userId: rawUserId };
      if (teamId) {
        query.teamId = teamId;
      } else {
        query.teamId = { $exists: false };
      }
      conversation = await Conversation.findOne(query);
      if (!conversation) {
        conversation = new Conversation({
          userId: rawUserId,
          teamId: teamId || undefined,
          title: team ? `Tactics chat: ${team.name}` : `WorldMind Football AI Chat`,
          messages: [],
        });
        await conversation.save();
      }
    }

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    // Set headers for SSE streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const rawHistory = conversation.messages.slice(-15);
    const formattedHistory = rawHistory.map((m: any) => ({
      sender: m.sender,
      text: m.text,
    }));

    const followUps = [
      'Compare Messi vs Ronaldo',
      'Explain the Offside rule simply',
      'Who has a better midfield right now?'
    ];

    if (!isAIConfigured()) {
      const mockResponseText = await geminiService.askDocumentQuestion('General Football Context', formattedHistory, text);
      res.write(`data: ${JSON.stringify({ type: 'chunk', text: mockResponseText })}\n\n`);
      conversation.messages.push({ sender: 'user', text } as any);
      conversation.messages.push({ sender: 'ai', text: mockResponseText } as any);
      await conversation.save();
      res.write(`data: ${JSON.stringify({ type: 'done', conversationId: conversation._id, suggestedFollowUp: followUps })}\n\n`);
      res.end();
      return;
    }

    // Setup Gemini Generative Model Stream with model fallback
    const teamContext = team ? `
Team: ${team.name}
Confederation: ${team.confederation}
FIFA Rank: ${team.fifaRanking}
Coach: ${team.coach}
Recent Form: ${team.recentForm.join(', ')}
Top Players: ${team.topPlayers.join(', ')}
Description: ${team.description}
Achievements: ${team.achievements.join(', ')}
` : '';

    const model = getGenerativeModelWithFallback();
    
    // Create prompt
    let conversationHistory = '';
    if (formattedHistory.length > 0) {
      conversationHistory = formattedHistory
        .map((msg: any) => `${msg.sender.toUpperCase()}: ${msg.text}`)
        .join('\n');
    }
    const finalPrompt = `You are WorldMind AI, an intelligent football chatbot assistant.
You are chatting with a user about football, squads, tactical analytics, and the FIFA World Cup.
Use the following context if they ask about a specific team:
"""
${teamContext || 'General football query.'}
"""

${conversationHistory ? `Conversation History:\n${conversationHistory}\n` : ''}
User's Question: "${text}"

Answer in a clear, professional, football-fan-friendly and analytical manner:`;

    const resultStream = await model.generateContentStream(finalPrompt);
    let completeResponse = '';

    for await (const chunk of resultStream.stream) {
      const chunkText = chunk.text();
      completeResponse += chunkText;
      res.write(`data: ${JSON.stringify({ type: 'chunk', text: chunkText })}\n\n`);
    }

    conversation.messages.push({ sender: 'user', text } as any);
    conversation.messages.push({ sender: 'ai', text: completeResponse } as any);
    await conversation.save();

    res.write(`data: ${JSON.stringify({
      type: 'done',
      conversationId: conversation._id,
      suggestedFollowUp: followUps
    })}\n\n`);
    res.end();

  } catch (error: any) {
    console.error('Streaming sendMessage failed:', error);
    res.write(`data: ${JSON.stringify({ type: 'error', error: error.message || 'Stream processing failed' })}\n\n`);
    res.end();
  }
};

/**
 * Public General SSE Chat Stream endpoint (Handles GET and POST for /api/v1/documents/public/general/chat-stream)
 */
export const publicGeneralChatStream = async (req: Request, res: Response): Promise<void> => {
  if (req.method === 'GET') {
    res.status(200).json({ status: 'active', message: 'WorldMind AI Public General Chat Stream endpoint is online.' });
    return;
  }

  const { text, history = [] } = req.body;
  const userText = text || req.body.question || 'Hello';

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const formattedHistory = Array.isArray(history)
      ? history.map((m: any) => `${(m.role || m.sender || 'user').toUpperCase()}: ${m.text || m.content}`).join('\n')
      : '';

    const prompt = `You are WorldMind AI, an expert FIFA World Cup and football analytics chatbot assistant.
${formattedHistory ? `Conversation History:\n${formattedHistory}\n` : ''}
User Question: "${userText}"

Provide a clear, engaging, intelligent response for a football fan.`;

    const followUps = [
      'Who is the favorite for the 2026 World Cup?',
      'Compare Messi vs Neymar',
      'Explain pressing tactics in modern football'
    ];

    if (!isAIConfigured()) {
      const fallbackText = await geminiService.askDocumentQuestion('General Football Context', [], userText);
      res.write(`data: ${JSON.stringify({ type: 'chunk', text: fallbackText })}\n\n`);
      res.write(`data: ${JSON.stringify({ type: 'done', suggestedFollowUp: followUps })}\n\n`);
      res.end();
      return;
    }

    const model = getGenerativeModelWithFallback();
    const resultStream = await model.generateContentStream(prompt);

    for await (const chunk of resultStream.stream) {
      const chunkText = chunk.text();
      res.write(`data: ${JSON.stringify({ type: 'chunk', text: chunkText })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ type: 'done', suggestedFollowUp: followUps })}\n\n`);
    res.end();
  } catch (error: any) {
    console.error('publicGeneralChatStream error:', error);
    const fallbackAns = await geminiService.askDocumentQuestion('General Football', [], userText);
    res.write(`data: ${JSON.stringify({ type: 'chunk', text: fallbackAns })}\n\n`);
    res.write(`data: ${JSON.stringify({ type: 'done', suggestedFollowUp: ['Who won 2022 World Cup?', 'Tell me about Neymar'] })}\n\n`);
    res.end();
  }
};

/**
 * Clear the conversation history.
 */
export const clearConversationHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawUserId = req.user?.userId || 'guest_user';
    const { conversationId } = req.params;

    const conversation = await Conversation.findOneAndUpdate(
      { _id: conversationId, userId: rawUserId },
      { $set: { messages: [] } },
      { new: true }
    );

    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    res.status(200).json({ message: 'Conversation history cleared successfully', conversation });
  } catch (error) {
    next(error);
  }
};
