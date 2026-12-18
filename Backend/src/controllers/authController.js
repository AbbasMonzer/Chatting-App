import * as authService from '../services/authService.js';
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  sessionCookieOptions,
} from '../config/session.js';
import { disconnectSession } from '../socket.js';

const setSessionCookie = (res, token) =>
  res.cookie(SESSION_COOKIE_NAME, token, { ...sessionCookieOptions, maxAge: SESSION_DURATION_MS });

export const register = async (req, res) => {
  const { email } = await authService.register(req.body ?? {});
  res.json({ email });
};

export const verifyRegister = async (req, res) => {
  const { user, token } = await authService.verifyRegister(req.body ?? {});
  setSessionCookie(res, token);
  res.status(201).json({ user });
};

export const login = async (req, res) => {
  const { email } = await authService.login(req.body ?? {});
  res.json({ email });
};

export const verifyLogin = async (req, res) => {
  const { user, token } = await authService.verifyLogin(req.body ?? {});
  setSessionCookie(res, token);
  res.json({ user });
};

export const logout = async (req, res) => {
  const session = await authService.logout(req.cookies?.[SESSION_COOKIE_NAME]);
  if (session) disconnectSession(session._id);
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);
  res.json({ message: 'Logged out' });
};

export const me = (req, res) => {
  res.json({ user: authService.toPublicUser(req.user) });
};
