import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient, UserRole } from '@prisma/client';
import { createError } from './errorHandler';

const prisma = new PrismaClient();

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: UserRole;
    name: string;
  };
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next(createError('No token provided', 401));
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET!) as {
      id: string;
      email: string;
      role: UserRole;
      name: string;
    };
    req.user = decoded;
    next();
  } catch {
    next(createError('Invalid or expired token', 401));
  }
}

export function authorize(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) return next(createError('Unauthorized', 401));
    if (!roles.includes(req.user.role)) {
      return next(createError('Forbidden: insufficient permissions', 403));
    }
    next();
  };
}

export async function auditLog(
  userId: string,
  action: string,
  entity: string,
  entityId?: string,
  oldValue?: object,
  newValue?: object,
  ipAddress?: string
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: { userId, action, entity, entityId, oldValue, newValue, ipAddress },
    });
  } catch {}
}
