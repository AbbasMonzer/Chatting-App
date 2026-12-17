import * as userService from '../services/userService.js';

// GET /api/users?search=sa
export const search = async (req, res) => {
  const users = await userService.searchUsers(req.user, req.query.search);
  res.json({ users });
};
