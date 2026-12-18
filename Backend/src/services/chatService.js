import AppError from '../utils/AppError.js';
import { MAX_MESSAGE_LENGTH } from '../models/Message.js';
import * as conversationRepo from '../repositories/conversationRepository.js';
import * as messageRepo from '../repositories/messageRepository.js';
import * as userRepo from '../repositories/userRepository.js';
import { toProfile } from './userService.js';
import { emitToUser, refreshPresence, chatListChanged } from '../socket.js';

const MESSAGES_PER_LOAD = 100;
const MAX_GROUP_SIZE = 50;

const toPublicConversation = (conversation, viewerId) => {
  const { participants, lastMessage: last } = conversation;
  const otherUser = conversation.isGroup
    ? null
    : toProfile(participants.find((p) => !p._id.equals(viewerId)) ?? participants[0]);

  return {
    id: conversation._id,
    isGroup: conversation.isGroup,
    name: conversation.isGroup ? conversation.name : otherUser.username,
    otherUser,
    adminId: conversation.admin,
    members: participants.map(toProfile),
    lastMessage: last?.text
      ? {
          text: last.text,
          senderId: last.sender,
          senderName: participants.find((p) => p._id.equals(last.sender))?.username,
          createdAt: last.createdAt,
        }
      : null,
    updatedAt: conversation.updatedAt,
  };
};

const toPublicMessage = (message) => ({
  id: message._id,
  conversationId: message.conversation,
  senderId: message.sender._id,
  senderName: message.sender.username,
  text: message.text,
  createdAt: message.createdAt,
});

const idsOf = (conversation) => conversation.participants.map((p) => p._id);

const getOwnConversation = async (conversationId, user) => {
  const conversation = await conversationRepo.findByIdForUser(conversationId, user._id);
  if (!conversation) throw new AppError('Conversation not found', 404);
  return conversation;
};

const getOwnGroup = async (conversationId, user, { adminOnly = false } = {}) => {
  const group = await getOwnConversation(conversationId, user);
  if (!group.isGroup) throw new AppError('This is not a group chat', 400);
  if (adminOnly && !group.admin?.equals(user._id)) {
    throw new AppError('Only the group admin can do that', 403);
  }
  return group;
};

const checkGroupName = (name) => {
  if (typeof name !== 'string' || !name.trim()) throw new AppError('Group name is required', 400);
  return name.trim();
};

const checkNewMembers = async (userIds, currentIds) => {
  if (!Array.isArray(userIds) || !userIds.every((id) => typeof id === 'string')) {
    throw new AppError('userIds must be a list of user ids', 400);
  }
  const current = currentIds.map(String);
  const newIds = [...new Set(userIds.map((id) => id.toLowerCase()))].filter((id) => !current.includes(id));
  if (newIds.length === 0) throw new AppError('Pick at least one person to add', 400);
  if (current.length + newIds.length > MAX_GROUP_SIZE) {
    throw new AppError(`A group can have at most ${MAX_GROUP_SIZE} people`, 400);
  }
  if ((await userRepo.countByIds(newIds)) !== newIds.length) throw new AppError('User not found', 404);
  return newIds;
};

export const listConversations = async (user) => {
  const conversations = await conversationRepo.findForUser(user._id);
  return conversations.map((c) => toPublicConversation(c, user._id));
};

export const openConversation = async (user, otherUserId) => {
  if (typeof otherUserId !== 'string' || !otherUserId) {
    throw new AppError('userId is required', 400);
  }
  if (user._id.equals(otherUserId)) {
    throw new AppError('You cannot start a chat with yourself', 400);
  }

  const otherUser = await userRepo.findById(otherUserId);
  if (!otherUser) throw new AppError('User not found', 404);

  let conversation = await conversationRepo.findBetween(user._id, otherUser._id);
  if (!conversation) {
    conversation = await conversationRepo.createConversation({ participants: [user._id, otherUser._id] });
    refreshPresence([user._id, otherUser._id]);
  }

  return toPublicConversation(conversation, user._id);
};

export const createGroup = async (user, { name, userIds }) => {
  const groupName = checkGroupName(name);
  const memberIds = await checkNewMembers(userIds, [user._id]);
  const group = await conversationRepo.createConversation({
    isGroup: true,
    name: groupName,
    admin: user._id,
    participants: [user._id, ...memberIds],
  });

  chatListChanged(idsOf(group));
  return toPublicConversation(group, user._id);
};

export const renameGroup = async (user, conversationId, name) => {
  const group = await getOwnGroup(conversationId, user, { adminOnly: true });
  const updated = await conversationRepo.updateConversation(group._id, { name: checkGroupName(name) });

  chatListChanged(idsOf(updated));
  return toPublicConversation(updated, user._id);
};

export const addMembers = async (user, conversationId, userIds) => {
  const group = await getOwnGroup(conversationId, user, { adminOnly: true });
  const newIds = await checkNewMembers(userIds, idsOf(group));
  const updated = await conversationRepo.updateConversation(group._id, {
    $addToSet: { participants: { $each: newIds } },
  });

  chatListChanged(idsOf(updated));
  return toPublicConversation(updated, user._id);
};

export const removeMember = async (user, conversationId, memberId) => {
  const leaving = user._id.equals(memberId);
  const group = await getOwnGroup(conversationId, user, { adminOnly: !leaving });
  const remaining = group.participants.filter((p) => !p._id.equals(memberId));
  if (remaining.length === group.participants.length) throw new AppError('Member not found', 404);

  const admin = group.admin?.equals(memberId) ? (remaining[0]?._id ?? null) : group.admin;
  const updated = await conversationRepo.updateConversation(group._id, {
    $pull: { participants: memberId },
    admin,
  });

  chatListChanged(idsOf(group));
  return leaving ? null : toPublicConversation(updated, user._id);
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
  const updated = await conversationRepo.updateConversation(conversation._id, {
    lastMessage: { text: message.text, sender: user._id, createdAt: message.createdAt },
  });

  for (const participant of updated.participants) {
    emitToUser(participant._id, 'message:new', {
      message: toPublicMessage(message),
      conversation: toPublicConversation(updated, participant._id),
    });
  }

  return { message: toPublicMessage(message), conversation: toPublicConversation(updated, user._id) };
};
