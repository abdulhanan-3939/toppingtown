import { Router } from 'express';
import * as order from '../controllers/order.controller';
import { authenticate, authorize } from '../middleware/auth';
import { Server } from 'socket.io';

const router = Router();
router.use(authenticate);

// We inject io at app startup
export function createOrderRouter(io: Server): Router {
  const ctrl = order.createOrderController(io);
  router.post('/', ctrl.createOrder.bind(ctrl));
  router.get('/', ctrl.getOrders.bind(ctrl));
  router.get('/kitchen', ctrl.getKitchenOrders.bind(ctrl));
  router.get('/:id', ctrl.getOrderById.bind(ctrl));
  router.patch('/:id/status', ctrl.updateOrderStatus.bind(ctrl));
  router.delete('/:id', authorize('SUPER_ADMIN', 'MANAGER', 'CASHIER'), ctrl.cancelOrder.bind(ctrl));
  return router;
}

export default router;
