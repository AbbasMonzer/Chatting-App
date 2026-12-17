import Message from '../models/Message.js';

// The newest `limit` messages, returned oldest first (the order they're shown in)
export const findLatest = async (conversationId, limit) =>
  (await Message.find({ conversation: conversationId }).sort({ createdAt: -1 }).limit(limit)).reverse();

export const createMessage = (data) => Message.create(data);
