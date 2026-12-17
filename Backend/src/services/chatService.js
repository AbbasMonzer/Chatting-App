import AppError from '../utils/AppError.js';
import { MAX_MESSAGE_LENGTH } from '../models/Message.js';
import * as conversationRepo from '../repositories/conversationRepository.js';
import * as messageRepo from '../repositories/messageRepository.js';
import * as userRepo from '../repositories/userRepository.js';
import { toProfile } from './userService.js';
import { emitToUser } from '../socket.js';

const MESSAGES_PER_LOAD = 100; // shortcut: only the newest 100 are loaded, add "load older" pages if chats get long

// A conversation as one user sees it: "otherUser" is the person they talk to
const toPublicConversation = (conversation, viewerId) => {
  const otherUser =
    conversation.participants.find((p) => !p._id.equals(viewerId)) ?? conversation.participants[0];
  const last = conversation.lastMessage;

  return {
    id: conversation._id,
    otherUser: toProfile(otherUser),
    lastMessage: last?.text
      ? { text: last.text, senderId: last.sender, createdAt: last.createdAt }
      : null,
    updatedAt: conversation.updatedAt,
  };
};

const toPublicMessage = (message) => ({
  id: message._id,
  conversationId: message.conversation,
  senderId: message.sender,
  text: message.text,
  createdAt: message.createdAt,
});

// Throws 404 unless the conversation exists AND this user is in it
const getOwnConversation = async (conversationId, user) => {
  const conversation = await conversationRepo.findByIdForUser(conversationId, user._id);
  if (!conversation) throw new AppError('Conversation not found', 404);
  return conversation;
};

export const listConversations = async (user) => {
  const conversations = await conversationRepo.findForUser(user._id);
  return conversations.map((c) => toPublicConversation(c, user._id));
};

// Returns the existing chat with this person, or starts a new one
export const openConversation = async (user, otherUserId) => {
  if (typeof otherUserId !== 'string' || !otherUserId) {
    throw new AppError('userId is required', 400);
  }
  if (user._id.equals(otherUserId)) {
    throw new AppError('You cannot start a chat with yourself', 400);
  }

  const otherUser = await userRepo.findById(otherUserId);
  if (!otherUser) throw new AppError('User not found', 404);

  // shortcut: two clicks at the same moment could create two chats; add a unique index if that ever happens
  const conversation =
    (await conversationRepo.findBetween(user._id, otherUser._id)) ??
    (await conversationRepo.createConversation([user._id, otherUser._id]));

  return toPublicConversation(conversation, user._id);
};

export const getMessages = async (user, conversationId) => {
  const conversation = await getOwnConversation(conversationId, user);
  const messages = await messageRepo.findLatest(conversation._id, MESSAGES_PER_LOAD);
  return messages.map(toPublicMessage);
};

export const sendMessage = async (user, conversationId, text) => {
  if (typeof text !== 'string' || !text.trim()) {
    throw new AppError('Message cannot be empty', 400);
  }
  if (text.length > MAX_MESSAGE_LENGTH) {
    throw new AppError(`Message must be at most ${MAX_MESSAGE_LENGTH} characters`, 400);
  }

  const conversation = await getOwnConversation(conversationId, user);
  const message = await messageRepo.createMessage({
    conversation: conversation._id,
    sender: user._id,
    text,
  });
  const updated = await conversationRepo.setLastMessage(conversation._id, {
    text: message.text,
    sender: message.sender,
    createdAt: message.createdAt,
  });

  // Push the new message live to both people (each sees the chat from their side)
  for (const participant of updated.participants) {
    emitToUser(participant._id, 'message:new', {
      message: toPublicMessage(message),
      conversation: toPublicConversation(updated, participant._id),
    });
  }

  return { message: toPublicMessage(message), conversation: toPublicConversation(updated, user._id) };
};
