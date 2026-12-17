import { Server } from 'socket.io';
import { SESSION_COOKIE_NAME } from './config/session.js';
import { getUserBySessionToken } from './services/authService.js';

// Socket.IO keeps a live connection open to each browser tab,
// so the server can push new messages without the page asking.

let io = null;
const openTabs = new Map(); // userId -> how many tabs that user has open

// Find one cookie in the raw "a=1; sid=abc" header
const readCookie = (header, name) => {
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
};

export const setupSocket = (httpServer, clientUrls) => {
  io = new Server(httpServer, { cors: { origin: clientUrls, credentials: true } });

  // Runs once per connection: the same session cookie check as requireAuth
  io.use(async (socket, next) => {
    try {
      const token = readCookie(socket.handshake.headers.cookie, SESSION_COOKIE_NAME);
      const user = await getUserBySessionToken(token);
      if (!user) return next(new Error('Not authenticated'));
      socket.data.userId = user._id.toString();
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', (socket) => {
    const { userId } = socket.data;

    // Each user gets a "room" named after their id; emitToUser sends to it
    socket.join(userId);

    // Online status: the first open tab makes you online
    const tabs = (openTabs.get(userId) ?? 0) + 1;
    openTabs.set(userId, tabs);
    if (tabs === 1) socket.broadcast.emit('presence:online', userId);
    socket.emit('presence:list', [...openTabs.keys()]);

    // ...and closing the last one makes you offline
    socket.on('disconnect', () => {
      const left = openTabs.get(userId) - 1;
      if (left > 0) return openTabs.set(userId, left);
      openTabs.delete(userId);
      io.emit('presence:offline', userId);
    });
  });
};

// Send an event to every open tab of one user
export const emitToUser = (userId, event, data) => {
  io?.to(userId.toString()).emit(event, data);
};
