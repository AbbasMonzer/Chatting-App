import Session from '../models/Session.js';

export const createSession = (data) => Session.create(data);

// Only sessions that haven't expired, with the user's details filled in
export const findActiveSessionWithUser = (tokenHash) =>
  Session.findOne({ tokenHash, expiresAt: { $gt: new Date() } }).populate('user');

// Deletes the session and returns it (null if it didn't exist)
export const deleteSession = (tokenHash) => Session.findOneAndDelete({ tokenHash });
