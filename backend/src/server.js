'use strict';

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load backend/.env first, then fallback to monorepo root .env if present
const localEnvPath = path.resolve(__dirname, '..', '.env');
const rootEnvPath = path.resolve(__dirname, '..', '..', '.env');
if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
}
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}
// Validate the configured JWT secret before starting services.
require('./utils/jwt').getJwtSecret();

const http = require('http');
const { Server } = require('socket.io');

const app = require('./app');
const db = require('./models');
const { connectDB, sequelize } = require('./config/database');
const { initBlockchain } = require('./config/blockchain');
const { startSyncScheduler, stopSyncScheduler } = require('./workers/blockchainSyncWorker');
const { verifyAccessToken } = require('./utils/jwt');
const { serializeUser } = require('./utils/serializer');
const { USER_STATUS, ADMIN_ROLES } = require('./utils/constants');
const messageService = require('./services/messageService');

function extractSocketToken(socket) {
  const authToken = socket.handshake?.auth?.token;
  if (typeof authToken === 'string' && authToken.trim()) {
    return authToken.trim().replace(/^Bearer\s+/i, '');
  }

  const header = socket.handshake?.headers?.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    return token || null;
  }

  return null;
}

function normalizeRoomId(payload) {
  if (payload === null || payload === undefined) return null;
  if (typeof payload === 'object') {
    const id = payload.roomId ?? payload.id;
    return id !== undefined && id !== null && id !== '' ? Number(id) : null;
  }
  const num = Number(payload);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function attachSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: app.buildCorsOriginValidator(),
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authenticate every Socket.IO handshake using JWT + active user lookup
  io.use(async (socket, next) => {
    try {
      const token = extractSocketToken(socket);
      if (!token) {
        return next(new Error('Unauthorized: missing token'));
      }

      const decoded = verifyAccessToken(token);
      const userId = decoded.sub || decoded.id;
      if (!userId) {
        return next(new Error('Unauthorized: invalid token payload'));
      }

      const user = await db.User.findOne({
        where: { id: userId },
        raw: true,
      });

      if (!user || user.statusId !== USER_STATUS.ACTIVE) {
        return next(new Error('Unauthorized: account inactive or not found'));
      }

      socket.user = serializeUser(user);
      return next();
    } catch {
      return next(new Error('Unauthorized: invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const actor = socket.user;
    socket.join(`user:${actor.id}`);
    if (ADMIN_ROLES.includes(actor.roleId)) {
      socket.join('admins');
    }

    socket.on('joinRoom', async (payload, ack) => {
      try {
        const roomId = normalizeRoomId(payload);
        if (!roomId) {
          if (typeof ack === 'function') ack({ errCode: 1, errMessage: 'Invalid roomId' });
          return;
        }

        const membership = await messageService.isRoomMember(roomId, actor);
        if (!membership.allowed) {
          if (typeof ack === 'function') {
            ack({ errCode: 403, errMessage: 'Forbidden: not a member of this chat room' });
          } else {
            socket.emit('socketError', { errCode: 403, errMessage: 'Forbidden: not a member of this chat room' });
          }
          return;
        }

        const roomChannel = `room:${roomId}`;
        socket.join(roomChannel);
        if (typeof ack === 'function') {
          ack({ errCode: 0, roomId });
        }
      } catch (err) {
        if (typeof ack === 'function') {
          ack({ errCode: -1, errMessage: err.message });
        }
      }
    });

    socket.on('sendDataClient', async (payload, ack) => {
      try {
        const roomId = normalizeRoomId(payload);
        const text = typeof payload?.text === 'string' ? payload.text : '';
        if (!roomId || !text.trim()) {
          if (typeof ack === 'function') {
            ack({ errCode: 1, errMessage: 'Missing roomId or text' });
          }
          return;
        }

        // Ignore any client-supplied userId; always authenticate via socket.user
        const result = await messageService.sendMessage({ roomId, text }, actor);
        if (result.errCode !== 0) {
          if (typeof ack === 'function') {
            ack(result);
          } else {
            socket.emit('socketError', { errCode: result.errCode, errMessage: result.errMessage });
          }
          return;
        }

        const roomChannel = `room:${roomId}`;
        socket.join(roomChannel);
        io.to(roomChannel).emit('sendDataServer', result.data);
        if (typeof ack === 'function') {
          ack({ errCode: 0, data: result.data });
        }
      } catch (err) {
        if (typeof ack === 'function') {
          ack({ errCode: -1, errMessage: err.message });
        }
      }
    });

    socket.on('loadRoomClient', async (payload) => {
      try {
        const roomId = normalizeRoomId(payload);
        if (roomId) {
          const membership = await messageService.isRoomMember(roomId, actor);
          if (membership.allowed) {
            io.to(`room:${roomId}`).emit('loadRoomServer', { roomId });
          }
          return;
        }
        // Without a specific roomId, notify only the requesting user's own sessions
        io.to(`user:${actor.id}`).emit('loadRoomServer', { userId: actor.id });
      } catch {
        // Ignore non-fatal refresh errors
      }
    });
  });

  return io;
}

function createServer() {
  const httpServer = http.createServer(app);
  const io = attachSocketIO(httpServer);
  return { httpServer, io };
}

async function startServer() {
  const port = Number(process.env.PORT) || 8063;
  const { httpServer, io } = createServer();

  try {
    await connectDB();
    console.log('[DB] MySQL connection established successfully.');
  } catch (err) {
    console.error('[DB] Failed to connect to database on startup:', err.message);
  }

  const { expirePendingPayments } = require('./services/orderService');
  let checking = false;
  const expiryTimer = setInterval(async () => {
    if (checking) return;
    checking = true;
    try {
      await expirePendingPayments();
    } catch (err) {
      console.error('[Payment expiry]', err.message);
    } finally {
      checking = false;
    }
  }, 60000);
  expiryTimer.unref();

  if (process.env.BLOCKCHAIN_ENABLED !== 'false') {
    try {
      const bcState = await initBlockchain();
      if (bcState.connected) {
        console.log(
          `[Blockchain] Connected to ${bcState.rpcUrl} (chainId=${bcState.chainId}, contract=${bcState.contractAddress})`
        );
      } else {
        console.warn(`[Blockchain] Running in degraded mode: ${bcState.lastError}`);
      }
      startSyncScheduler();
    } catch (err) {
      console.warn('[Blockchain] Startup initialization skipped:', err.message);
    }
  } else {
    console.log('[Blockchain] Disabled via BLOCKCHAIN_ENABLED=false');
  }

  await new Promise((resolve) => {
    httpServer.listen(port, () => {
      console.log(`[Server] Backend API & Socket.IO listening on port ${port}`);
      resolve();
    });
  });

  let shuttingDown = false;
  async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[Server] Received ${signal}. Shutting down gracefully...`);

    clearInterval(expiryTimer);
    stopSyncScheduler();

    try {
      await new Promise((resolve) => io.close(() => resolve()));
    } catch {
      // ignore
    }

    try {
      await new Promise((resolve) => httpServer.close(() => resolve()));
    } catch {
      // ignore
    }

    try {
      await sequelize.close();
    } catch {
      // ignore
    }

    process.exit(0);
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return { httpServer, io };
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[Server] Fatal startup error:', err);
    process.exit(1);
  });
}

module.exports = {
  createServer,
  attachSocketIO,
  startServer,
};
