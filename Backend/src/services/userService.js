import * as userRepo from '../repositories/userRepository.js';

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
