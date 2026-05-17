import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middleware/auth';
const router = Router();
const prisma = new PrismaClient();
router.use(authenticate);
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await prisma.setting.findMany();
    const obj: Record<string, string> = {};
    for (const s of settings) obj[s.key] = s.value;
    res.json({ success: true, data: obj });
  } catch (err) { next(err); }
});
router.put('/', authorize('SUPER_ADMIN', 'MANAGER'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const entries = Object.entries(req.body);
    await Promise.all(entries.map(([key, value]) =>
      prisma.setting.upsert({ where: { key }, create: { key, value: String(value) }, update: { value: String(value) } })
    ));
    res.json({ success: true, message: 'Settings updated' });
  } catch (err) { next(err); }
});
export default router;
