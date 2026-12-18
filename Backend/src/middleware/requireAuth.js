import AppError from '../utils/AppError.js';
import { SESSION_COOKIE_NAME } from '../config/session.js';
import { getUserBySessionToken } from '../services/authService.js';

const requireAuth = async (req, res, next) => {
  const user = await getUserBySessionToken(req.cookies?.[SESSION_COOKIE_NAME]);
  if (!user) throw new AppError('Not authenticated', 401);
  req.user = user;
  next();
};

export default requireAuth;
