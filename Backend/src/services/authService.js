import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import AppError from '../utils/AppError.js';
import { SESSION_DURATION_MS } from '../config/session.js';
import * as userRepo from '../repositories/userRepository.js';
import * as sessionRepo from '../repositories/sessionRepository.js';

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72; // bcrypt ignores anything past 72 bytes

// We store a hash of the session token, so a database leak doesn't leak sessions
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const normalize = (value) => value.trim().toLowerCase();

// The user fields that are safe to send to the browser (never the password)
export const toPublicUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  bio: user.bio,
  createdAt: user.createdAt,
});

const createSessionFor = async (user) => {
  const token = crypto.randomBytes(32).toString('hex');
  await sessionRepo.createSession({
    user: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
  });
  return token;
};

export const register = async ({ username, email, password }) => {
  if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Username, email and password are required', 400);
  }
  // truncates() counts bytes, not letters: emoji and non-English letters take 2 to 4 bytes each
  if (password.length < MIN_PASSWORD_LENGTH || bcrypt.truncates(password)) {
    throw new AppError(
      `Password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters (emoji and non-English letters count as more than one)`,
      400
    );
  }

  const cleanUsername = normalize(username);
  const cleanEmail = normalize(email);

  if (await userRepo.existsByUsername(cleanUsername)) {
    throw new AppError('Username already taken', 409);
  }
  if (await userRepo.existsByEmail(cleanEmail)) {
    throw new AppError('Email already registered', 409);
  }

  const user = await userRepo.createUser({
    username: cleanUsername,
    email: cleanEmail,
    password: await bcrypt.hash(password, SALT_ROUNDS),
  });

  const token = await createSessionFor(user);
  return { user: toPublicUser(user), token };
};

export const login = async ({ email, password }) => {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Email and password are required', 400);
  }

  const user = await userRepo.findByEmailWithPassword(normalize(email));
  // Same message either way, so nobody can find out which emails are registered
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = await createSessionFor(user);
  return { user: toPublicUser(user), token };
};

// Ends the session and returns it (null if there was none), so its live connections can be closed too
export const logout = async (token) => (token ? sessionRepo.deleteSession(hashToken(token)) : null);

// The session behind a cookie token, with its user filled in, or null if it ended.
// Socket.IO uses it: it needs the session's id and end time, not just the user.
export const getActiveSession = async (token) => {
  if (!token) return null;
  const session = await sessionRepo.findActiveSessionWithUser(hashToken(token));
  return session?.user ? session : null;
};

// Used by the auth middleware
export const getUserBySessionToken = async (token) => (await getActiveSession(token))?.user ?? null;
