import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { errorHandler, notFound } from './middleware/errorHandler';
import { logger } from './utils/logger';

import authRoutes from './routes/auth.routes';
import menuRoutes from './routes/menu.routes';
import { createOrderRouter } from './routes/order.routes';
import tableRoutes from './routes/table.routes';
import customerRoutes from './routes/customer.routes';
import paymentRoutes from './routes/payment.routes';
import inventoryRoutes from './routes/inventory.routes';
import deliveryRoutes from './routes/delivery.routes';
import staffRoutes from './routes/staff.routes';
import dashboardRoutes from './routes/dashboard.routes';
import reportRoutes from './routes/report.routes';
import settingRoutes from './routes/setting.routes';

dotenv.config();

export function createApp(io: Server) {
  const app = express();

  // ── Security ────────────────────────────────────────────────────────────────
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    message: { success: false, message: 'Too many requests, please try again later.' },
  });
  app.use('/api', limiter);

  app.use(cors({
    origin: [process.env.FRONTEND_URL || 'http://localhost:5173'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }));

  // ── Middleware ──────────────────────────────────────────────────────────────
  // Skip compression for socket.io to prevent on-headers ERR_HTTP_HEADERS_SENT crash
  app.use((req, res, next) => {
    if (req.path.startsWith('/socket.io')) return next();
    return compression()(req, res, next);
  });
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(morgan('combined', { stream: { write: (msg) => logger.http(msg.trim()) } }));
  app.use('/uploads', express.static('uploads'));

  // ── Health ──────────────────────────────────────────────────────────────────
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'Topping Town API', timestamp: new Date() });
  });

  // ── Routes ──────────────────────────────────────────────────────────────────
  app.use('/api/auth',      authRoutes);
  app.use('/api/menu',      menuRoutes);
  app.use('/api/orders',    createOrderRouter(io));
  app.use('/api/tables',    tableRoutes);
  app.use('/api/customers', customerRoutes);
  app.use('/api/payments',  paymentRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/delivery',  deliveryRoutes);
  app.use('/api/staff',     staffRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/reports',   reportRoutes);
  app.use('/api/settings',  settingRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
