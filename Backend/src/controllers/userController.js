import * as userService from '../services/userService.js';

// GET /api/users?search=sa
export const search = async (req, res) => {
  const users = await userService.searchUsers(req.user, req.query.search);
  res.json({ users });
};

// PATCH /api/users/me  { username?, bio? }
export const updateMe = async (req, res) => {
  const user = await userService.updateProfile(req.user, req.body ?? {});
  res.json({ user });
};
