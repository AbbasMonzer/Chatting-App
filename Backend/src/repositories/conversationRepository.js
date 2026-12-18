import Conversation from '../models/Conversation.js';

const PARTICIPANT_FIELDS = 'username bio';

export const findForUser = (userId) =>
  Conversation.find({ participants: userId })
    .sort({ updatedAt: -1 })
    .populate('participants', PARTICIPANT_FIELDS);

export const findByIdForUser = (id, userId) =>
  Conversation.findOne({ _id: id, participants: userId }).populate('participants', PARTICIPANT_FIELDS);

export const findBetween = (userA, userB) =>
  Conversation.findOne({
    isGroup: { $ne: true },
    participants: { $all: [userA, userB], $size: 2 },
  }).populate('participants', PARTICIPANT_FIELDS);

export const createConversation = async (data) =>
  (await Conversation.create(data)).populate('participants', PARTICIPANT_FIELDS);

export const updateConversation = (id, update) =>
  Conversation.findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true }).populate(
    'participants',
    PARTICIPANT_FIELDS
  );

export const findParticipantIds = (userId) =>
  Conversation.distinct('participants', { participants: userId });
