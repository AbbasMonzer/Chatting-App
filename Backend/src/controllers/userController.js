import * as userService from '../services/userService.js';

export const search = async (req, res) => {
  const users = await userService.searchUsers(req.user, req.query.search);
  res.json({ users });
};

export const updateMe = async (req, res) => {
  const user = await userService.updateProfile(req.user, req.body ?? {});
  res.json({ user });
};
