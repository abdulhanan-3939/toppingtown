import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import { createError } from '../middleware/errorHandler';
import { getCache, setCache, deleteCachePattern } from '../utils/redis';

const prisma = new PrismaClient();

export async function getCategories(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const cached = await getCache('menu:categories');
    if (cached) { res.json({ success: true, data: cached }); return; }

    const categories = await prisma.menuCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { items: { where: { isAvailable: true } } } } },
    });
    await setCache('menu:categories', categories, 600);
    res.json({ success: true, data: categories });
  } catch (err) { next(err); }
}

export async function getMenuItems(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { categoryId, search, featured } = req.query;
    const cacheKey = `menu:items:${categoryId || 'all'}:${search || ''}:${featured || ''}`;
    const cached = await getCache(cacheKey);
    if (cached) { res.json({ success: true, data: cached }); return; }

    const items = await prisma.menuItem.findMany({
      where: {
        isAvailable: true,
        ...(categoryId ? { categoryId: String(categoryId) } : {}),
        ...(featured ? { isFeatured: true } : {}),
        ...(search ? { name: { contains: String(search), mode: 'insensitive' } } : {}),
      },
      include: { category: { select: { id: true, name: true, color: true } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    await setCache(cacheKey, items, 300);
    res.json({ success: true, data: items });
  } catch (err) { next(err); }
}

export async function createMenuItem(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const item = await prisma.menuItem.create({ data: req.body });
    await deleteCachePattern('menu:items:*');
    res.status(201).json({ success: true, data: item });
  } catch (err) { next(err); }
}

export async function updateMenuItem(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const item = await prisma.menuItem.update({ where: { id: req.params.id }, data: req.body });
    await deleteCachePattern('menu:items:*');
    res.json({ success: true, data: item });
  } catch (err) { next(err); }
}

export async function deleteMenuItem(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    await prisma.menuItem.update({ where: { id: req.params.id }, data: { isAvailable: false } });
    await deleteCachePattern('menu:items:*');
    res.json({ success: true, message: 'Item deactivated' });
  } catch (err) { next(err); }
}

export async function createCategory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const cat = await prisma.menuCategory.create({ data: req.body });
    await deleteCachePattern('menu:categories*');
    res.status(201).json({ success: true, data: cat });
  } catch (err) { next(err); }
}

export async function getAddOns(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const addOns = await prisma.menuAddOn.findMany({ where: { isActive: true } });
    res.json({ success: true, data: addOns });
  } catch (err) { next(err); }
}
