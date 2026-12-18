import Session from '../models/Session.js';

export const createSession = (data) => Session.create(data);

export const findActiveSessionWithUser = (tokenHash) =>
  Session.findOne({ tokenHash, expiresAt: { $gt: new Date() } }).populate('user');

export const deleteSession = (tokenHash) => Session.findOneAndDelete({ tokenHash });
