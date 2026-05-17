import { Router } from 'express';
import * as payment from '../controllers/payment.controller';
import { authenticate } from '../middleware/auth';
const router = Router();
router.use(authenticate);
router.post('/', payment.processPayment);
router.get('/:id/invoice', payment.getInvoice);
export default router;
