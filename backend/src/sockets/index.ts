import { Server } from 'socket.io';
import { logger } from '../utils/logger';

export function setupSocketHandlers(io: Server): void {
  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);

    // Join terminal room (reception or dining-hall)
    socket.on('join:terminal', (terminal: string) => {
      socket.join(`terminal:${terminal}`);
      logger.debug(`Socket ${socket.id} joined terminal:${terminal}`);
    });

    // Join role room (kitchen, admin, etc.)
    socket.on('join:role', (role: string) => {
      socket.join(`role:${role}`);
      logger.debug(`Socket ${socket.id} joined role:${role}`);
    });

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });
}

// Emit helpers used by controllers
export function emitOrderCreated(io: Server, order: unknown): void {
  io.emit('order:created', order);
}

export function emitOrderUpdated(io: Server, order: unknown): void {
  io.emit('order:updated', order);
}

export function emitTableUpdated(io: Server, table: unknown): void {
  io.emit('table:updated', table);
}

export function emitDeliveryUpdated(io: Server, delivery: unknown): void {
  io.emit('delivery:updated', delivery);
}

export function emitKitchenAlert(io: Server, message: string): void {
  io.to('role:CHEF').emit('kitchen:alert', { message, timestamp: new Date() });
}
