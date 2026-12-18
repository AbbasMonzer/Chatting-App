import { Server } from 'socket.io';
import { SESSION_COOKIE_NAME } from './config/session.js';
import { getActiveSession } from './services/authService.js';
import { findParticipantIds } from './repositories/conversationRepository.js';

let io = null;
const openTabs = new Map();

const readCookie = (header, name) => {
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
};

const findContacts = async (userId) =>
  (await findParticipantIds(userId)).map(String).filter((id) => id !== userId);

const emitToUsers = (userIds, event, data) => {
  if (userIds.length > 0) io.to(userIds).emit(event, data);
};

export const setupSocket = (httpServer, allowOrigin) => {
  io = new Server(httpServer, { cors: { origin: allowOrigin, credentials: true } });

  io.use(async (socket, next) => {
    try {
      const token = readCookie(socket.handshake.headers.cookie, SESSION_COOKIE_NAME);
      const session = await getActiveSession(token);
      if (!session) return next(new Error('Not authenticated'));
      socket.data.userId = session.user._id.toString();
      socket.data.sessionId = session._id.toString();
      socket.data.expiresAt = session.expiresAt;
      next();
    } catch (error) {
      next(error);
    }
  });

  io.on('connection', (socket) => {
    const { userId, sessionId, expiresAt } = socket.data;

    socket.join([userId, sessionId]);

    const expiry = setTimeout(() => socket.disconnect(), expiresAt - Date.now());

    const tabs = (openTabs.get(userId) ?? 0) + 1;
    openTabs.set(userId, tabs);

    socket.on('disconnect', () => {
      clearTimeout(expiry);
      const left = openTabs.get(userId) - 1;
      if (left > 0) return openTabs.set(userId, left);
      openTabs.delete(userId);
      findContacts(userId)
        .then((contacts) => !openTabs.has(userId) && emitToUsers(contacts, 'presence:offline', userId))
        .catch(console.error);
    });

    findContacts(userId)
      .then((contacts) => {
        if (tabs === 1 && openTabs.has(userId)) emitToUsers(contacts, 'presence:online', userId);
        socket.emit('presence:list', contacts.filter((id) => openTabs.has(id)));
      })
      .catch(console.error);
  });
};

export const emitToUser = (userId, event, data) => {
  io?.to(userId.toString()).emit(event, data);
};

export const refreshPresence = (userIds) => {
  for (const userId of userIds.map(String)) {
    if (!openTabs.has(userId)) continue;
    findContacts(userId)
      .then((contacts) => emitToUser(userId, 'presence:list', contacts.filter((id) => openTabs.has(id))))
      .catch(console.error);
  }
};

export const chatListChanged = (userIds) => {
  for (const userId of userIds) emitToUser(userId, 'conversations:changed');
  refreshPresence(userIds);
};

export const disconnectSession = (sessionId) => {
  io?.in(sessionId.toString()).disconnectSockets();
};
