import AppError from '../utils/AppError.js';
import * as userRepo from '../repositories/userRepository.js';
import { toPublicUser } from './authService.js';

const SEARCH_LIMIT = 10;

// What other people may see about a user (no email, no password)
export const toProfile = (user) => ({
  id: user._id,
  username: user.username,
  bio: user.bio,
});

export const searchUsers = async (currentUser, search) => {
  // Usernames only contain a-z, 0-9 and _, so drop anything else.
  // This also makes the text safe to use inside a regex.
  const text = String(search ?? '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (!text) return [];

  const users = await userRepo.searchByUsername(text, currentUser._id, SEARCH_LIMIT);
  return users.map(toProfile);
};

// Changes your own username and/or bio; the User schema checks their rules (length, letters).
// shortcut: people who chat with you see a new username after their next reload or new message; push it live if that matters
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
