import express from 'express';
import { startSession, getUserSessions, getSessionById, completeSession, retrySessionEvaluation } from '../controllers/sessionController.js';
import { generateTechnicalRound, submitTechnicalSubmission } from '../controllers/technicalRoundController.js';
import liveInterviewRoutes from './liveInterviewRoutes.js';
import { protect } from '../middleware/authMiddleware.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(protect);

router.post('/start', aiLimiter, startSession);
router.get('/', getUserSessions);
router.get('/:id', getSessionById);
router.post('/:id/complete', completeSession);
router.post('/:id/retry-evaluation', aiLimiter, retrySessionEvaluation);

// Round 2: Company-Tailored Technical Coding & Concept Routes
router.post('/:id/technical/generate', aiLimiter, generateTechnicalRound);
router.post('/:id/technical/submit', aiLimiter, submitTechnicalSubmission);

// Live Video Call Interview Mode Endpoints
router.use('/:id/live', liveInterviewRoutes);

export default router;

