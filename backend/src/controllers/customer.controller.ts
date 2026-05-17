import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

export async function getCustomers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { search, page = '1', limit = '20' } = req.query;
    const skip = (parseInt(String(page)) - 1) * parseInt(String(limit));
    const where = search
      ? { OR: [{ name: { contains: String(search), mode: 'insensitive' as const } }, { phone: { contains: String(search) } }] }
      : {};
    const [customers, total] = await Promise.all([
      prisma.customer.findMany({ where, skip, take: parseInt(String(limit)), orderBy: { name: 'asc' }, include: { loyaltyAccount: { select: { tier: true, totalPoints: true } } } }),
      prisma.customer.count({ where }),
    ]);
    res.json({ success: true, data: customers, meta: { total } });
  } catch (err) { next(err); }
}

export async function getCustomerById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        loyaltyAccount: { include: { transactions: { take: 10, orderBy: { createdAt: 'desc' } }, coupons: { where: { isActive: true } } } },
        orders: { take: 10, orderBy: { createdAt: 'desc' }, select: { id: true, orderNumber: true, total: true, status: true, createdAt: true } },
      },
    });
    if (!customer) return next(createError('Customer not found', 404));
    res.json({ success: true, data: customer });
  } catch (err) { next(err); }
}

export async function createCustomer(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const customer = await prisma.customer.create({
      data: { ...req.body, phone: req.body.phone.trim() },
    });
    // Auto-create loyalty account
    await prisma.loyaltyAccount.create({ data: { customerId: customer.id } });
    res.status(201).json({ success: true, data: customer });
  } catch (err: any) {
    if (err.code === 'P2002') return next(createError('Phone number already registered', 409));
    next(err);
  }
}

export async function updateCustomer(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const customer = await prisma.customer.update({ where: { id: req.params.id }, data: req.body });
    res.json({ success: true, data: customer });
  } catch (err) { next(err); }
}

export async function searchCustomerByPhone(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { phone } = req.query;
    if (!phone) return next(createError('Phone number required', 400));
    const customer = await prisma.customer.findFirst({
      where: { phone: { contains: String(phone) } },
      include: { loyaltyAccount: { select: { tier: true, totalPoints: true } } },
    });
    res.json({ success: true, data: customer });
  } catch (err) { next(err); }
}
