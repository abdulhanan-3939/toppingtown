import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();

export async function getDashboardStats(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today); todayEnd.setHours(23, 59, 59, 999);

    const [
      todaySales,
      activeOrders,
      kitchenQueue,
      pendingDeliveries,
      totalCustomers,
      topItems,
      recentOrders,
      salesByHour,
      paymentBreakdown,
      inventoryAlerts,
    ] = await Promise.all([
      // Today's revenue
      prisma.payment.aggregate({ where: { processedAt: { gte: today, lte: todayEnd } }, _sum: { amount: true }, _count: true }),
      // Active orders
      prisma.order.count({ where: { status: { in: ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'SERVED'] } } }),
      // Kitchen queue
      prisma.order.count({ where: { status: { in: ['PENDING', 'PREPARING'] } } }),
      // Pending deliveries
      prisma.delivery.count({ where: { status: { in: ['PENDING', 'ASSIGNED', 'PICKED_UP', 'ON_THE_WAY'] } } }),
      // Total customers
      prisma.customer.count({ where: { isActive: true } }),
      // Top selling items today
      prisma.orderItem.groupBy({
        by: ['menuItemId'],
        where: { order: { createdAt: { gte: today, lte: todayEnd }, status: { not: 'CANCELLED' } } },
        _sum: { quantity: true, totalPrice: true },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5,
      }),
      // Recent orders
      prisma.order.findMany({
        where: { createdAt: { gte: today } },
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: { id: true, orderNumber: true, type: true, status: true, total: true, createdAt: true, table: { select: { number: true } } },
      }),
      // Sales by hour (today)
      prisma.$queryRaw<{ hour: number; revenue: number; count: number }[]>`
        SELECT EXTRACT(HOUR FROM p."processedAt") as hour,
               SUM(p.amount) as revenue, COUNT(*) as count
        FROM payments p
        WHERE p."processedAt" >= ${today} AND p."processedAt" <= ${todayEnd}
        GROUP BY hour ORDER BY hour
      `,
      // Payment method breakdown today
      prisma.payment.groupBy({
        by: ['method'],
        where: { processedAt: { gte: today, lte: todayEnd } },
        _sum: { amount: true },
        _count: true,
      }),
      // Inventory low stock alerts
      prisma.inventoryItem.findMany({
        where: { isActive: true, quantity: { lte: 10 } },
        select: { id: true, name: true, quantity: true, minStock: true, unit: true },
        take: 5,
      }),
    ]);

    // Enrich top items with names
    const topItemIds = topItems.map(i => i.menuItemId);
    const menuItems = await prisma.menuItem.findMany({ where: { id: { in: topItemIds } }, select: { id: true, name: true, image: true } });
    const menuMap = new Map(menuItems.map(m => [m.id, m]));
    const enrichedTopItems = topItems.map(i => ({ ...i, menuItem: menuMap.get(i.menuItemId) }));

    res.json({
      success: true,
      data: {
        todaySales: { revenue: todaySales._sum.amount || 0, orders: todaySales._count },
        activeOrders,
        kitchenQueue,
        pendingDeliveries,
        totalCustomers,
        topItems: enrichedTopItems,
        recentOrders,
        salesByHour,
        paymentBreakdown,
        inventoryAlerts: inventoryAlerts.map(i => ({ ...i, isLowStock: i.quantity <= i.minStock })),
      },
    });
  } catch (err) { next(err); }
}
