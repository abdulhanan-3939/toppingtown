import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import { createApp } from './app';
import { logger } from './utils/logger';
import { getRedisClient } from './utils/redis';
import { setupSocketHandlers } from './sockets';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const PORT = process.env.PORT || 5000;
const prisma = new PrismaClient();

async function main() {
  await prisma.$connect();
  logger.info('✅ PostgreSQL connected');

  const redis = getRedisClient();
  await redis.ping();
  logger.info('✅ Redis connected');

  // Create io FIRST with a temporary http server
  const tempServer = http.createServer();
  const io = new SocketIOServer(tempServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // Create express app with io injected
  const app = createApp(io);

  // Create the REAL http server with express app
  const server = http.createServer(app);

  // Attach Socket.IO to real server
  io.attach(server);


  setupSocketHandlers(io);

  server.listen(PORT, () => {
    logger.info(`🍕 Topping Town API  →  http://localhost:${PORT}`);
    logger.info(`📡 Socket.IO ready   →  ws://localhost:${PORT}`);
    logger.info(`🌍 Environment       →  ${process.env.NODE_ENV || 'development'}`);
  });

  const shutdown = async (signal: string) => {
    logger.info(`${signal} — shutting down gracefully`);
    await prisma.$disconnect();
    redis.quit();
    server.close(() => { logger.info('Server closed'); process.exit(0); });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
}

main().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});

// Prevent Socket.IO / polling edge-case errors from crashing the entire process
process.on('uncaughtException', (err: Error) => {
  if ((err as any).code === 'ERR_HTTP_HEADERS_SENT') {
    logger.warn('Suppressed ERR_HTTP_HEADERS_SENT (Socket.IO polling race)');
    return; // safe to ignore — response already sent
  }
  logger.error('Uncaught exception:', err);
  // Give logger time to flush then exit
  setTimeout(() => process.exit(1), 500);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
});

