import { Router } from 'express';
import { createSession, getSessions, getStats, getUserProgress, getAnalytics } from '../controllers/sessionController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);
router.post('/',           createSession);
router.get('/',            getSessions);
router.get('/stats',       getStats);
router.get('/analytics',   getAnalytics);
router.get('/progress',    getUserProgress);

export default router;
