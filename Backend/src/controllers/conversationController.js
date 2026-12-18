import * as chatService from '../services/chatService.js';

export const list = async (req, res) => {
  const conversations = await chatService.listConversations(req.user);
  res.json({ conversations });
};

export const open = async (req, res) => {
  const conversation = await chatService.openConversation(req.user, req.body?.userId);
  res.json({ conversation });
};

export const createGroup = async (req, res) => {
  const conversation = await chatService.createGroup(req.user, req.body ?? {});
  res.status(201).json({ conversation });
};

export const rename = async (req, res) => {
  const conversation = await chatService.renameGroup(req.user, req.params.id, req.body?.name);
  res.json({ conversation });
};

export const addMembers = async (req, res) => {
  const conversation = await chatService.addMembers(req.user, req.params.id, req.body?.userIds);
  res.json({ conversation });
};

export const removeMember = async (req, res) => {
  const conversation = await chatService.removeMember(req.user, req.params.id, req.params.userId);
  res.json({ conversation });
};

export const messages = async (req, res) => {
  const messages = await chatService.getMessages(req.user, req.params.id);
  res.json({ messages });
};

export const send = async (req, res) => {
  const result = await chatService.sendMessage(req.user, req.params.id, req.body?.text);
  res.status(201).json(result);
};
