import { Router } from 'express';
import { 
  predictMatch, getPredictionHistory, deletePrediction 
} from '../controllers/predictionController';
import { authenticateToken, optionalAuthenticateToken } from '../middleware/auth';

const router = Router();

router.get('/predict', (req, res) => {
  res.json({
    success: true,
    message: 'WorldMind AI Prediction endpoint is ready. Send a POST request to this endpoint with team1Name and team2Name.',
    exampleBody: {
      team1Name: 'Argentina',
      team2Name: 'France',
      team1Form: 'W W W W W',
      team2Form: 'W W D W W',
      weather: 'Clear',
      venue: 'Lusail Stadium'
    }
  });
});

router.post('/predict', optionalAuthenticateToken as any, predictMatch as any);
router.get('/history', authenticateToken as any, getPredictionHistory as any);
router.delete('/:id', authenticateToken as any, deletePrediction as any);

export default router;
