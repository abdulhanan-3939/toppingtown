import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

export async function getTables(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const tables = await prisma.restaurantTable.findMany({
      where: { isActive: true },
      include: {
        orders: {
          where: { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED'] } },
          select: { id: true, orderNumber: true, status: true, total: true, createdAt: true },
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { number: 'asc' },
    });
    res.json({ success: true, data: tables });
  } catch (err) { next(err); }
}

export async function updateTableStatus(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const table = await prisma.restaurantTable.update({
      where: { id: req.params.id },
      data: { status: req.body.status },
    });
    res.json({ success: true, data: table });
  } catch (err) { next(err); }
}

export async function createTable(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const table = await prisma.restaurantTable.create({ data: req.body });
    res.status(201).json({ success: true, data: table });
  } catch (err) { next(err); }
}

export async function updateTable(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const table = await prisma.restaurantTable.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: table });
  } catch (err) { next(err); }
}

export async function transferTable(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { fromTableId, toTableId, orderId } = req.body;
    const toTable = await prisma.restaurantTable.findUnique({ where: { id: toTableId } });
    if (!toTable || toTable.status === 'OCCUPIED') return next(createError('Target table is not available', 400));

    await prisma.$transaction([
      prisma.order.update({ where: { id: orderId }, data: { tableId: toTableId } }),
      prisma.restaurantTable.update({ where: { id: toTableId }, data: { status: 'OCCUPIED' } }),
      prisma.restaurantTable.update({ where: { id: fromTableId }, data: { status: 'AVAILABLE' } }),
    ]);
    res.json({ success: true, message: 'Table transferred successfully' });
  } catch (err) { next(err); }
}

export async function getReservations(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const reservations = await prisma.reservation.findMany({
      include: { table: { select: { number: true, name: true } } },
      orderBy: { date: 'asc' },
    });
    res.json({ success: true, data: reservations });
  } catch (err) { next(err); }
}

export async function createReservation(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const res2 = await prisma.reservation.create({ data: req.body });
    res.status(201).json({ success: true, data: res2 });
  } catch (err) { next(err); }
}
