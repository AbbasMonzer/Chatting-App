import * as authService from '../services/authService.js';
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  sessionCookieOptions,
} from '../config/session.js';

const setSessionCookie = (res, token) =>
  res.cookie(SESSION_COOKIE_NAME, token, { ...sessionCookieOptions, maxAge: SESSION_DURATION_MS });

export const register = async (req, res) => {
  const { user, token } = await authService.register(req.body ?? {});
  setSessionCookie(res, token);
  res.status(201).json({ user });
};

export const login = async (req, res) => {
  const { user, token } = await authService.login(req.body ?? {});
  setSessionCookie(res, token);
  res.json({ user });
};

export const logout = async (req, res) => {
  await authService.logout(req.cookies?.[SESSION_COOKIE_NAME]);
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);
  res.json({ message: 'Logged out' });
};

export const me = (req, res) => {
  res.json({ user: authService.toPublicUser(req.user) });
};
