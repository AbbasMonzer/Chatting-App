import AppError from '../utils/AppError.js';
import * as userRepo from '../repositories/userRepository.js';
import { toPublicUser } from './authService.js';

const SEARCH_LIMIT = 10;

export const toProfile = (user) => ({
  id: user._id,
  username: user.username,
  bio: user.bio,
});

export const searchUsers = async (currentUser, search) => {
  const text = String(search ?? '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!text) return [];

  const users = await userRepo.searchByUsername(text, currentUser._id, SEARCH_LIMIT);
  return users.map(toProfile);
};

export const updateProfile = async (user, { username, bio }) => {
  if ((username !== undefined && typeof username !== 'string') || (bio !== undefined && typeof bio !== 'string')) {
    throw new AppError('Username and bio must be text', 400);
  }

  const changes = {};
  if (username !== undefined) {
    changes.username = username.trim().toLowerCase();
    if (changes.username !== user.username && (await userRepo.existsByUsername(changes.username))) {
      throw new AppError('Username already taken', 409);
    }
  }
  if (bio !== undefined) changes.bio = bio;

  return toPublicUser(await userRepo.updateById(user._id, changes));
};
