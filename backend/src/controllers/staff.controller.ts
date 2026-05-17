import { Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';
import bcrypt from 'bcryptjs';
import { createError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

export async function getStaff(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const staff = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, phone: true, isActive: true, avatar: true, createdAt: true },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: staff });
  } catch (err) { next(err); }
}

export async function createStaff(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, password, role, phone } = req.body;
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase(), passwordHash, role, phone },
      select: { id: true, name: true, email: true, role: true, phone: true },
    });
    res.status(201).json({ success: true, data: user });
  } catch (err: any) {
    if (err.code === 'P2002') return next(createError('Email already exists', 409));
    next(err);
  }
}

export async function updateStaff(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { password, ...rest } = req.body;
    const data: Record<string, any> = { ...rest };
    if (password) data.passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.update({ where: { id: req.params.id }, data, select: { id: true, name: true, email: true, role: true, isActive: true } });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
}

export async function getAttendance(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { date, userId } = req.query;
    const where: Record<string, any> = {};
    if (userId) where.userId = String(userId);
    if (date) {
      const d = new Date(String(date));
      where.date = { gte: new Date(d.setHours(0,0,0,0)), lt: new Date(d.setHours(23,59,59,999)) };
    }
    const records = await prisma.staffAttendance.findMany({
      where,
      include: { user: { select: { id: true, name: true, role: true } } },
      orderBy: { date: 'desc' },
    });
    res.json({ success: true, data: records });
  } catch (err) { next(err); }
}

export async function checkIn(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.params.userId || req.user!.id;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const record = await prisma.staffAttendance.upsert({
      where: { userId_date: { userId, date: today } },
      create: { userId, date: today, checkIn: new Date(), status: 'PRESENT' },
      update: { checkIn: new Date() },
    });
    res.json({ success: true, data: record });
  } catch (err) { next(err); }
}

export async function checkOut(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = req.params.userId || req.user!.id;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const record = await prisma.staffAttendance.update({
      where: { userId_date: { userId, date: today } },
      data: { checkOut: new Date() },
    });
    res.json({ success: true, data: record });
  } catch (err) { next(err); }
}

export async function getShifts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const shifts = await prisma.staffShift.findMany({
      where: { isActive: true },
      include: { user: { select: { id: true, name: true, role: true } } },
    });
    res.json({ success: true, data: shifts });
  } catch (err) { next(err); }
}

export async function createShift(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const shift = await prisma.staffShift.create({ data: req.body });
    res.status(201).json({ success: true, data: shift });
  } catch (err) { next(err); }
}
