import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();

export async function getSalesReport(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { from, to, groupBy = 'day' } = req.query;
    const start = from ? new Date(String(from)) : new Date(new Date().setDate(new Date().getDate() - 30));
    const end = to ? new Date(String(to)) : new Date();
    end.setHours(23, 59, 59, 999);

    const [salesData, totalRevenue, totalOrders, avgOrderValue, cancelledOrders] = await Promise.all([
      prisma.$queryRaw<{ period: string; revenue: number; orders: number }[]>`
        SELECT 
          DATE_TRUNC(${String(groupBy)}, o."createdAt") as period,
          SUM(p.amount) as revenue,
          COUNT(DISTINCT o.id) as orders
        FROM orders o
        JOIN payments p ON o.id = p."orderId"
        WHERE o."createdAt" >= ${start} AND o."createdAt" <= ${end}
          AND o.status NOT IN ('CANCELLED')
        GROUP BY period
        ORDER BY period ASC
      `,
      prisma.payment.aggregate({ where: { processedAt: { gte: start, lte: end } }, _sum: { amount: true } }),
      prisma.order.count({ where: { createdAt: { gte: start, lte: end }, status: { not: 'CANCELLED' } } }),
      prisma.payment.aggregate({ where: { processedAt: { gte: start, lte: end } }, _avg: { amount: true } }),
      prisma.order.count({ where: { createdAt: { gte: start, lte: end }, status: 'CANCELLED' } }),
    ]);

    res.json({
      success: true,
      data: {
        salesData,
        summary: {
          totalRevenue: totalRevenue._sum.amount || 0,
          totalOrders,
          avgOrderValue: avgOrderValue._avg.amount || 0,
          cancelledOrders,
        },
      },
    });
  } catch (err) { next(err); }
}

export async function getProductReport(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { from, to } = req.query;
    const start = from ? new Date(String(from)) : new Date(new Date().setDate(new Date().getDate() - 30));
    const end = to ? new Date(String(to)) : new Date();
    end.setHours(23, 59, 59, 999);

    const topProducts = await prisma.orderItem.groupBy({
      by: ['menuItemId'],
      where: { order: { createdAt: { gte: start, lte: end }, status: { not: 'CANCELLED' } } },
      _sum: { quantity: true, totalPrice: true },
      _count: true,
      orderBy: { _sum: { quantity: 'desc' } },
      take: 20,
    });

    const ids = topProducts.map(p => p.menuItemId);
    const menuItems = await prisma.menuItem.findMany({ where: { id: { in: ids } }, include: { category: { select: { name: true } } } });
    const itemMap = new Map(menuItems.map(m => [m.id, m]));

    const enriched = topProducts.map(p => ({ ...p, menuItem: itemMap.get(p.menuItemId) }));
    res.json({ success: true, data: enriched });
  } catch (err) { next(err); }
}

export async function getPaymentReport(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { from, to } = req.query;
    const start = from ? new Date(String(from)) : new Date(new Date().setDate(new Date().getDate() - 30));
    const end = to ? new Date(String(to)) : new Date();
    end.setHours(23, 59, 59, 999);

    const breakdown = await prisma.payment.groupBy({
      by: ['method'],
      where: { processedAt: { gte: start, lte: end } },
      _sum: { amount: true },
      _count: true,
    });

    const total = breakdown.reduce((sum, b) => sum + (b._sum.amount || 0), 0);
    const enriched = breakdown.map(b => ({ ...b, percentage: total > 0 ? ((b._sum.amount || 0) / total * 100).toFixed(1) : '0' }));

    res.json({ success: true, data: enriched });
  } catch (err) { next(err); }
}

export async function getStaffReport(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { from, to } = req.query;
    const start = from ? new Date(String(from)) : new Date(new Date().setDate(new Date().getDate() - 30));
    const end = to ? new Date(String(to)) : new Date();

    const attendance = await prisma.staffAttendance.groupBy({
      by: ['userId', 'status'],
      where: { date: { gte: start, lte: end } },
      _count: true,
    });

    const userIds = [...new Set(attendance.map(a => a.userId))];
    const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true, role: true } });
    const userMap = new Map(users.map(u => [u.id, u]));

    const grouped: Record<string, any> = {};
    for (const a of attendance) {
      if (!grouped[a.userId]) grouped[a.userId] = { user: userMap.get(a.userId), attendance: {} };
      grouped[a.userId].attendance[a.status] = a._count;
    }

    res.json({ success: true, data: Object.values(grouped) });
  } catch (err) { next(err); }
}
