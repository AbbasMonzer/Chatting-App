import User from '../models/User.js';

export const findByEmailWithPassword = (email) => User.findOne({ email }).select('+password');

export const existsByUsername = (username) => User.exists({ username });

export const existsByEmail = (email) => User.exists({ email });

export const createUser = (data) => User.create(data);

// Checks these fields against the User schema rules (e.g. username length) without saving anything
export const validateFields = (fields) => new User(fields).validate(Object.keys(fields));

export const findById = (id) => User.findById(id);

// How many of these ids belong to real users
export const countByIds = (ids) => User.countDocuments({ _id: { $in: ids } });

// Applies changes, checked by the User schema rules, and returns the user after them
export const updateById = (id, changes) =>
  User.findByIdAndUpdate(id, changes, { returnDocument: 'after', runValidators: true });

// Usernames containing `text`, except the user who is searching
export const searchByUsername = (text, excludeId, limit) =>
  User.find({ username: { $regex: text }, _id: { $ne: excludeId } })
    .sort({ username: 1 })
    .limit(limit);
