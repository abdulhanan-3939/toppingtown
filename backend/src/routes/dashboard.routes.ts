import { Router } from 'express';
import { getDashboardStats } from '../controllers/dashboard.controller';
import { authenticate, authorize } from '../middleware/auth';
const router = Router();
router.use(authenticate);
router.get('/', authorize('SUPER_ADMIN', 'MANAGER'), getDashboardStats);
export default router;
