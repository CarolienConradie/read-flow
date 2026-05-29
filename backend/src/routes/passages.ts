import { Router } from 'express';
import { getPassages, getPassageWithQuestions } from '../controllers/passageController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);
router.get('/', getPassages);
router.get('/:id', getPassageWithQuestions);

export default router;
