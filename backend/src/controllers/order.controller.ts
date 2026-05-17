import { Response, NextFunction } from 'express';
import { PrismaClient, OrderStatus, OrderType } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { emitOrderCreated, emitOrderUpdated } from '../sockets';
import { Server } from 'socket.io';

const prisma = new PrismaClient();

// Generates sequential order numbers like TT-20240502-001
async function generateOrderNumber(): Promise<string> {
  const today = new Date();
  const prefix = `TT-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;

  const lastOrder = await prisma.order.findFirst({
    where: { orderNumber: { startsWith: prefix } },
    orderBy: { createdAt: 'desc' },
  });

  const seq = lastOrder
    ? parseInt(lastOrder.orderNumber.split('-')[3] || '0') + 1
    : 1;

  return `${prefix}-${String(seq).padStart(3, '0')}`;
}

export function createOrderController(io: Server) {
  return {
    async createOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
      try {
        const { type, tableId, customerId, items, notes, discount, discountType, source } = req.body;

        if (!items?.length) return next(createError('Order must have at least one item', 400));

        // Use a transaction for safe concurrent order creation
        const order = await prisma.$transaction(async (tx) => {
          const orderNumber = await generateOrderNumber();

          // Fetch menu items to get prices
          const menuItemIds = items.map((i: { menuItemId: string }) => i.menuItemId);
          const menuItems = await tx.menuItem.findMany({ where: { id: { in: menuItemIds } } });
          const menuMap = new Map(menuItems.map((m) => [m.id, m]));

          let subtotal = 0;
          const orderItems = items.map((item: { menuItemId: string; quantity: number; notes?: string; customizations?: object }) => {
            const menuItem = menuMap.get(item.menuItemId);
            if (!menuItem) throw createError(`Menu item ${item.menuItemId} not found`, 404);
            const unitPrice = menuItem.price;
            const totalPrice = unitPrice * item.quantity;
            subtotal += totalPrice;
            return { menuItemId: item.menuItemId, quantity: item.quantity, unitPrice, totalPrice, notes: item.notes, customizations: item.customizations };
          });

          const discountAmount = discountType === 'PERCENTAGE'
            ? (subtotal * (discount || 0)) / 100
            : (discount || 0);
          const taxableAmount = subtotal - discountAmount;
          const taxRate = parseFloat(process.env.TAX_RATE || '0.17');
          const tax = taxableAmount * taxRate;
          const total = taxableAmount + tax;

          // If dine-in, lock and update table
          if (type === 'DINE_IN' && tableId) {
            const table = await tx.restaurantTable.findUnique({ where: { id: tableId } });
            if (!table) throw createError('Table not found', 404);
            await tx.restaurantTable.update({ where: { id: tableId }, data: { status: 'OCCUPIED' } });
          }

          const newOrder = await tx.order.create({
            data: {
              orderNumber,
              type,
              tableId,
              customerId,
              cashierId: req.user?.id,
              subtotal,
              discount: discountAmount,
              discountType,
              tax,
              total,
              notes,
              source: source || 'POS',
              status: 'PENDING',
              items: { create: orderItems },
            },
            include: {
              items: { include: { menuItem: { select: { id: true, name: true, preparationTime: true } } } },
              table: { select: { id: true, number: true, name: true } },
              customer: { select: { id: true, name: true, phone: true } },
            },
          });

          return newOrder;
        });

        emitOrderCreated(io, order);
        res.status(201).json({ success: true, data: order });
      } catch (err) { next(err); }
    },

    async getOrders(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
      try {
        const { status, type, date, page = '1', limit = '20' } = req.query;
        const skip = (parseInt(String(page)) - 1) * parseInt(String(limit));

        const where: Record<string, unknown> = {};
        if (status) where.status = String(status);
        if (type) where.type = String(type);
        if (date) {
          const d = new Date(String(date));
          where.createdAt = { gte: new Date(d.setHours(0, 0, 0, 0)), lt: new Date(d.setHours(23, 59, 59, 999)) };
        }

        const [orders, total] = await Promise.all([
          prisma.order.findMany({
            where,
            skip,
            take: parseInt(String(limit)),
            orderBy: { createdAt: 'desc' },
            include: {
              items: { include: { menuItem: { select: { id: true, name: true } } } },
              table: { select: { id: true, number: true, name: true } },
              customer: { select: { id: true, name: true, phone: true } },
              payment: true,
            },
          }),
          prisma.order.count({ where }),
        ]);

        res.json({ success: true, data: orders, meta: { total, page: parseInt(String(page)), limit: parseInt(String(limit)) } });
      } catch (err) { next(err); }
    },

    async getOrderById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
      try {
        const order = await prisma.order.findUnique({
          where: { id: req.params.id },
          include: {
            items: { include: { menuItem: true, addOns: { include: { addOn: true } } } },
            table: true,
            customer: true,
            payment: true,
            delivery: { include: { rider: { select: { id: true, name: true, phone: true } } } },
          },
        });
        if (!order) return next(createError('Order not found', 404));
        res.json({ success: true, data: order });
      } catch (err) { next(err); }
    },

    async updateOrderStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
      try {
        const { status } = req.body;
        const order = await prisma.order.update({
          where: { id: req.params.id },
          data: {
            status,
            ...(status === 'COMPLETED' || status === 'SERVED' ? { completedAt: new Date() } : {}),
          },
          include: {
            items: { include: { menuItem: { select: { id: true, name: true } } } },
            table: { select: { id: true, number: true } },
          },
        });

        // Free table if order is completed/cancelled
        if ((status === 'COMPLETED' || status === 'CANCELLED') && order.tableId) {
          await prisma.restaurantTable.update({
            where: { id: order.tableId },
            data: { status: 'AVAILABLE' },
          });
        }

        emitOrderUpdated(io, order);
        res.json({ success: true, data: order });
      } catch (err) { next(err); }
    },

    async cancelOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
      try {
        const order = await prisma.order.findUnique({ where: { id: req.params.id } });
        if (!order) return next(createError('Order not found', 404));
        if (order.isPaid) return next(createError('Cannot cancel a paid order', 400));

        const updated = await prisma.order.update({
          where: { id: req.params.id },
          data: { status: 'CANCELLED' },
        });

        if (order.tableId) {
          await prisma.restaurantTable.update({ where: { id: order.tableId }, data: { status: 'AVAILABLE' } });
        }

        emitOrderUpdated(io, updated);
        res.json({ success: true, data: updated });
      } catch (err) { next(err); }
    },

    async getKitchenOrders(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
      try {
        const orders = await prisma.order.findMany({
          where: { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY'] } },
          include: {
            items: { include: { menuItem: { select: { id: true, name: true, preparationTime: true } } } },
            table: { select: { number: true, name: true } },
          },
          orderBy: { createdAt: 'asc' },
        });
        res.json({ success: true, data: orders });
      } catch (err) { next(err); }
    },
  };
}

// We need io reference — export a factory
let io: Server;
export function setIO(socketIO: Server): void { io = socketIO; }
