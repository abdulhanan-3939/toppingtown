import { Router } from 'express';
import * as menu from '../controllers/menu.controller';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/categories', menu.getCategories);
router.post('/categories', authorize('SUPER_ADMIN', 'MANAGER'), menu.createCategory);
router.get('/items', menu.getMenuItems);
router.post('/items', authorize('SUPER_ADMIN', 'MANAGER'), menu.createMenuItem);
router.put('/items/:id', authorize('SUPER_ADMIN', 'MANAGER'), menu.updateMenuItem);
router.delete('/items/:id', authorize('SUPER_ADMIN', 'MANAGER'), menu.deleteMenuItem);
router.get('/addons', menu.getAddOns);

export default router;
