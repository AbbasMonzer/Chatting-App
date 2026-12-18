import User from '../models/User.js';

export const findByEmailWithPassword = (email) => User.findOne({ email }).select('+password');

export const existsByUsername = (username) => User.exists({ username });

export const existsByEmail = (email) => User.exists({ email });

export const createUser = (data) => User.create(data);

export const validateFields = (fields) => new User(fields).validate(Object.keys(fields));

export const findById = (id) => User.findById(id);

export const countByIds = (ids) => User.countDocuments({ _id: { $in: ids } });

export const updateById = (id, changes) =>
  User.findByIdAndUpdate(id, changes, { returnDocument: 'after', runValidators: true });

export const searchByUsername = (text, excludeId, limit) =>
  User.find({ username: { $regex: text }, _id: { $ne: excludeId } })
    .sort({ username: 1 })
    .limit(limit);
