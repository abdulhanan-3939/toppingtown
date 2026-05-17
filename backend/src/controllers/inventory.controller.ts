import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();

export async function getInventory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { search, lowStock } = req.query;
    const items = await prisma.inventoryItem.findMany({
      where: {
        isActive: true,
        ...(search ? { name: { contains: String(search), mode: 'insensitive' } } : {}),
        ...(lowStock === 'true' ? { quantity: { lte: prisma.inventoryItem.fields.minStock } } : {}),
      },
      include: { supplier: { select: { id: true, name: true } } },
      orderBy: { name: 'asc' },
    });
    // Tag low stock
    const enriched = items.map(i => ({ ...i, isLowStock: i.quantity <= i.minStock }));
    res.json({ success: true, data: enriched });
  } catch (err) { next(err); }
}

export async function updateInventoryItem(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const item = await prisma.inventoryItem.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
}

export async function createInventoryItem(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const item = await prisma.inventoryItem.create({ data: req.body });
    res.status(201).json({ success: true, data: item });
  } catch (err) { next(err); }
}

export async function getSuppliers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const suppliers = await prisma.supplier.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
    res.json({ success: true, data: suppliers });
  } catch (err) { next(err); }
}

export async function createSupplier(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const supplier = await prisma.supplier.create({ data: req.body });
    res.status(201).json({ success: true, data: supplier });
  } catch (err) { next(err); }
}

export async function getPurchaseOrders(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const orders = await prisma.purchaseOrder.findMany({
      include: { supplier: { select: { id: true, name: true } }, items: { include: { ingredient: { select: { id: true, name: true, unit: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: orders });
  } catch (err) { next(err); }
}

export async function createPurchaseOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { supplierId, items, notes } = req.body;
    const totalCost = items.reduce((sum: number, i: { quantity: number; unitCost: number }) => sum + i.quantity * i.unitCost, 0);
    const orderNo = `PO-${Date.now()}`;
    const po = await prisma.purchaseOrder.create({
      data: { orderNo, supplierId, totalCost, notes, items: { create: items } },
      include: { items: true },
    });
    res.status(201).json({ success: true, data: po });
  } catch (err) { next(err); }
}

export async function receivePurchaseOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const po = await prisma.purchaseOrder.findUnique({ where: { id: req.params.id }, include: { items: true } });
    if (!po) { res.status(404).json({ success: false, message: 'PO not found' }); return; }

    await prisma.$transaction(async (tx) => {
      for (const item of po.items) {
        await tx.inventoryItem.update({
          where: { id: item.ingredientId },
          data: { quantity: { increment: item.receivedQuantity || item.quantity } },
        });
      }
      await tx.purchaseOrder.update({ where: { id: po.id }, data: { status: 'RECEIVED', receivedAt: new Date() } });
    });

    res.json({ success: true, message: 'Purchase order received and stock updated' });
  } catch (err) { next(err); }
}

export async function recordWaste(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { ingredientId, quantity, reason } = req.body;
    await prisma.$transaction([
      prisma.wasteRecord.create({ data: { ingredientId, quantity, reason } }),
      prisma.inventoryItem.update({ where: { id: ingredientId }, data: { quantity: { decrement: quantity } } }),
    ]);
    res.status(201).json({ success: true, message: 'Waste recorded' });
  } catch (err) { next(err); }
}
