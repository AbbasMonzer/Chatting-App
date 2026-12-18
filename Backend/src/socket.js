import { Server } from 'socket.io';
import { SESSION_COOKIE_NAME } from './config/session.js';
import { getActiveSession } from './services/authService.js';
import { findParticipantIds } from './repositories/conversationRepository.js';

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

// Online status is private: only your contacts (people who share a chat with you) see it
const findContacts = async (userId) =>
  (await findParticipantIds(userId)).map(String).filter((id) => id !== userId);

// Send an event to the rooms of these users.
// Careful: given an empty list, Socket.IO would send it to EVERYONE, so skip that case.
const emitToUsers = (userIds, event, data) => {
  if (userIds.length > 0) io.to(userIds).emit(event, data);
};

export const setupSocket = (httpServer, allowOrigin) => {
  io = new Server(httpServer, { cors: { origin: allowOrigin, credentials: true } });

  // Runs once per connection: the same session cookie check as requireAuth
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

    // Two "rooms": one named after the user (emitToUser sends to it),
    // one named after the login session (logging out closes it, see disconnectSession)
    socket.join([userId, sessionId]);

    // The session can expire while the tab stays open: close the connection then
    // (setTimeout can wait about 24 days at most; sessions last 7)
    const expiry = setTimeout(() => socket.disconnect(), expiresAt - Date.now());

    // Online status: the first open tab makes you online
    const tabs = (openTabs.get(userId) ?? 0) + 1;
    openTabs.set(userId, tabs);

    // ...and closing the last one makes you offline
    socket.on('disconnect', () => {
      clearTimeout(expiry);
      const left = openTabs.get(userId) - 1;
      if (left > 0) return openTabs.set(userId, left);
      openTabs.delete(userId);
      findContacts(userId)
        // Skip it if a new tab connected meanwhile (reloading a page reconnects at once)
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

// Send an event to every open tab of one user
export const emitToUser = (userId, event, data) => {
  io?.to(userId.toString()).emit(event, data);
};

// Send each of these users a fresh list of which contacts are online,
// e.g. after a new chat made them contacts, or leaving a group ended that
export const refreshPresence = (userIds) => {
  for (const userId of userIds.map(String)) {
    if (!openTabs.has(userId)) continue; // offline: they get the list when they connect
    findContacts(userId)
      .then((contacts) => emitToUser(userId, 'presence:list', contacts.filter((id) => openTabs.has(id))))
      .catch(console.error);
  }
};

// These users' chat lists changed (a group was created, renamed, or got or lost members):
// their tabs reload the list, and they get fresh online statuses
export const chatListChanged = (userIds) => {
  for (const userId of userIds) emitToUser(userId, 'conversations:changed');
  refreshPresence(userIds);
};

// Close the live connection of every tab that uses this login session (on logout)
export const disconnectSession = (sessionId) => {
  io?.in(sessionId.toString()).disconnectSockets();
};
