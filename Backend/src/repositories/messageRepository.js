import Message from '../models/Message.js';

const SENDER_FIELDS = 'username';

export const findLatest = async (conversationId, limit) =>
  (
    await Message.find({ conversation: conversationId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('sender', SENDER_FIELDS)
  ).reverse();

export const createMessage = async (data) =>
  (await Message.create(data)).populate('sender', SENDER_FIELDS);
