import User from '../models/User.js';

export const findByEmailWithPassword = (email) => User.findOne({ email }).select('+password');

export const existsByUsername = (username) => User.exists({ username });

export const existsByEmail = (email) => User.exists({ email });

export const createUser = (data) => User.create(data);
