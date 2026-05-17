import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

export async function getDeliveries(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status } = req.query;
    const deliveries = await prisma.delivery.findMany({
      where: status ? { status: String(status) as any } : {},
      include: {
        order: { select: { orderNumber: true, total: true, customer: { select: { name: true, phone: true } } } },
        rider: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: deliveries });
  } catch (err) { next(err); }
}

export async function assignRider(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { riderId } = req.body;
    const delivery = await prisma.delivery.update({
      where: { id: req.params.id },
      data: { riderId, status: 'ASSIGNED' },
      include: { rider: { select: { id: true, name: true } } },
    });
    res.json({ success: true, data: delivery });
  } catch (err) { next(err); }
}

export async function updateDeliveryStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { status } = req.body;
    const data: Record<string, any> = { status };
    if (status === 'PICKED_UP') data.pickedUpAt = new Date();
    if (status === 'DELIVERED') data.deliveredAt = new Date();

    const delivery = await prisma.delivery.update({ where: { id: req.params.id }, data });
    if (status === 'DELIVERED') {
      await prisma.order.update({ where: { id: delivery.orderId }, data: { status: 'COMPLETED', completedAt: new Date() } });
    }
    res.json({ success: true, data: delivery });
  } catch (err) { next(err); }
}

export async function getRiders(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const riders = await prisma.user.findMany({
      where: { role: 'DELIVERY_RIDER', isActive: true },
      select: { id: true, name: true, phone: true },
    });
    res.json({ success: true, data: riders });
  } catch (err) { next(err); }
}
