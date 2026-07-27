import { Router } from 'express';
import { 
  analyzeDocument, 
  classifyDocument, 
  chatWithAgent, 
  recommendNextSteps,
  generateBlogArticle
} from '../controllers/aiController';
import { authenticateToken, optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

// Allow optional auth for Agentic AI endpoints
router.use(optionalAuthenticateToken as any);

router.get('/chat', (req, res) => {
  res.json({
    success: true,
    message: 'WorldMind Agentic AI Chat Endpoint is operational. Send a POST request to this endpoint with text, question, or currentQuestion.',
    exampleBody: {
      text: 'Analyze the tactics of Argentina',
      history: []
    }
  });
});

router.post('/analyze', analyzeDocument as any);
router.post('/classify', classifyDocument as any);
router.post('/chat', chatWithAgent as any);
router.post('/recommend', recommendNextSteps as any);
router.post('/generate-blog', generateBlogArticle as any);

export default router;
