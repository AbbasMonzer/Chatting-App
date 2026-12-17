import Message from '../models/Message.js';

// Each message comes with its sender's current username (group chats show it).
// Messages store only the sender's id, because usernames can change.
const SENDER_FIELDS = 'username';

// The newest `limit` messages, returned oldest first (the order they're shown in)
export const findLatest = async (conversationId, limit) =>
  (
    await Message.find({ conversation: conversationId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('sender', SENDER_FIELDS)
  ).reverse();

export const createMessage = async (data) =>
  (await Message.create(data)).populate('sender', SENDER_FIELDS);
