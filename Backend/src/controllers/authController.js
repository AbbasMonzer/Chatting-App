import * as authService from '../services/authService.js';
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_MS,
  sessionCookieOptions,
} from '../config/session.js';
import { disconnectSession } from '../socket.js';

const setSessionCookie = (res, token) =>
  res.cookie(SESSION_COOKIE_NAME, token, { ...sessionCookieOptions, maxAge: SESSION_DURATION_MS });

// Step 1 of signing up: emails a code (the account is made in step 2)
export const register = async (req, res) => {
  const { email } = await authService.register(req.body ?? {});
  res.json({ email });
};

// Step 2: the code from the email creates the account and logs in
export const verifyRegister = async (req, res) => {
  const { user, token } = await authService.verifyRegister(req.body ?? {});
  setSessionCookie(res, token);
  res.status(201).json({ user });
};

// Step 1 of logging in: checks the password, then emails a code
export const login = async (req, res) => {
  const { email } = await authService.login(req.body ?? {});
  res.json({ email });
};

// Step 2: the code from the email logs in
export const verifyLogin = async (req, res) => {
  const { user, token } = await authService.verifyLogin(req.body ?? {});
  setSessionCookie(res, token);
  res.json({ user });
};

export const logout = async (req, res) => {
  const session = await authService.logout(req.cookies?.[SESSION_COOKIE_NAME]);
  // Close the live connection of every tab using this session, so none keeps receiving messages
  if (session) disconnectSession(session._id);
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);
  res.json({ message: 'Logged out' });
};

export const me = (req, res) => {
  res.json({ user: authService.toPublicUser(req.user) });
};
