import Conversation from '../models/Conversation.js';

// Only the public user fields; never the email or password
const PARTICIPANT_FIELDS = 'username bio';

export const findForUser = (userId) =>
  Conversation.find({ participants: userId })
    .sort({ updatedAt: -1 })
    .populate('participants', PARTICIPANT_FIELDS);

// The conversation only if this user is in it
export const findByIdForUser = (id, userId) =>
  Conversation.findOne({ _id: id, participants: userId }).populate('participants', PARTICIPANT_FIELDS);

// The private chat between two people; never a group, even a group of just those two
export const findBetween = (userA, userB) =>
  Conversation.findOne({
    isGroup: { $ne: true }, // $ne also matches chats saved before groups existed (no isGroup at all)
    participants: { $all: [userA, userB], $size: 2 },
  }).populate('participants', PARTICIPANT_FIELDS);

export const createConversation = async (data) =>
  (await Conversation.create(data)).populate('participants', PARTICIPANT_FIELDS);

// Applies a change (a new last message, name or member list) and returns the conversation after it
export const updateConversation = (id, update) =>
  Conversation.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true }).populate(
    'participants',
    PARTICIPANT_FIELDS
  );

// The ids of everyone who shares a chat with this user (the user included)
export const findParticipantIds = (userId) =>
  Conversation.distinct('participants', { participants: userId });
