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

export const findBetween = (userA, userB) =>
  Conversation.findOne({ participants: { $all: [userA, userB], $size: 2 } }).populate(
    'participants',
    PARTICIPANT_FIELDS
  );

export const createConversation = async (participants) =>
  (await Conversation.create({ participants })).populate('participants', PARTICIPANT_FIELDS);

export const setLastMessage = (id, lastMessage) =>
  Conversation.findByIdAndUpdate(id, { lastMessage }, { returnDocument: 'after' }).populate(
    'participants',
    PARTICIPANT_FIELDS
  );
