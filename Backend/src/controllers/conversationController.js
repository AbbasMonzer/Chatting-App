import * as chatService from '../services/chatService.js';

// GET /api/conversations
export const list = async (req, res) => {
  const conversations = await chatService.listConversations(req.user);
  res.json({ conversations });
};

// POST /api/conversations  { userId }
export const open = async (req, res) => {
  const conversation = await chatService.openConversation(req.user, req.body?.userId);
  res.json({ conversation });
};

// GET /api/conversations/:id/messages
export const messages = async (req, res) => {
  const messages = await chatService.getMessages(req.user, req.params.id);
  res.json({ messages });
};

// POST /api/conversations/:id/messages  { text }
export const send = async (req, res) => {
  const result = await chatService.sendMessage(req.user, req.params.id, req.body?.text);
  res.status(201).json(result);
};
