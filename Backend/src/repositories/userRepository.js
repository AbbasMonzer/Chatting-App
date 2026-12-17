import User from '../models/User.js';

export const findByEmailWithPassword = (email) => User.findOne({ email }).select('+password');

export const existsByUsername = (username) => User.exists({ username });

export const existsByEmail = (email) => User.exists({ email });

export const createUser = (data) => User.create(data);

export const findById = (id) => User.findById(id);

// Usernames containing `text`, except the user who is searching
export const searchByUsername = (text, excludeId, limit) =>
  User.find({ username: { $regex: text }, _id: { $ne: excludeId } })
    .sort({ username: 1 })
    .limit(limit);
