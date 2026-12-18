import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import AppError from '../utils/AppError.js';
import { sendEmail } from '../utils/sendEmail.js';
import { SESSION_DURATION_MS } from '../config/session.js';
import * as userRepo from '../repositories/userRepository.js';
import * as sessionRepo from '../repositories/sessionRepository.js';
import * as emailCodeRepo from '../repositories/emailCodeRepository.js';

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

const CODE_MINUTES = 10;
const RESEND_WAIT_MS = 60 * 1000;
const MAX_CODE_TRIES = 5;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const normalize = (value) => value.trim().toLowerCase();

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

const codeEmails = {
  signup: (code) => ({
    subject: 'Your Chat App sign-up code',
    text: `Your code is ${code}. Type it in Chat App to finish signing up. It works for ${CODE_MINUTES} minutes.\n\nIf you didn't sign up, you can ignore this email.`,
  }),
  login: (code) => ({
    subject: 'Your Chat App login code',
    text: `Your code is ${code}. Type it in Chat App to finish logging in. It works for ${CODE_MINUTES} minutes.\n\nIf this wasn't you, someone knows your password, but they can't log in without this code. Don't share it.`,
  }),
};

const sendCode = async (email, purpose, details) => {
  const last = await emailCodeRepo.findCode(email, purpose);
  if (last && Date.now() - last.sentAt < RESEND_WAIT_MS) {
    throw new AppError('We just emailed you a code. Wait a minute before asking for another', 429);
  }

  const code = crypto.randomInt(1_000_000).toString().padStart(6, '0');
  const saved = await emailCodeRepo.saveCode({
    email,
    purpose,
    ...details,
    codeHash: await bcrypt.hash(code, SALT_ROUNDS),
    tries: 0,
    sentAt: new Date(),
    expiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
  });

  try {
    await sendEmail({ to: email, ...codeEmails[purpose](code) });
  } catch (err) {
    console.error('Sending an email failed:', err);
    await emailCodeRepo.deleteCode(saved._id);
    throw new AppError("We couldn't send the email. Try again in a moment", 503);
  }
};

const checkCode = async ({ email, code }, purpose) => {
  if (typeof email !== 'string' || typeof code !== 'string') {
    throw new AppError('Email and code are required', 400);
  }
  const entry = await emailCodeRepo.addTry(normalize(email), purpose, MAX_CODE_TRIES);
  if (!entry) throw new AppError('This code no longer works. Ask for a new one', 400);
  if (!(await bcrypt.compare(code.trim(), entry.codeHash))) throw new AppError('Wrong code', 401);

  await emailCodeRepo.deleteCode(entry._id);
  return entry;
};

export const register = async ({ username, email, password }) => {
  if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Username, email and password are required', 400);
  }
  if (password.length < MIN_PASSWORD_LENGTH || bcrypt.truncates(password)) {
    throw new AppError(
      `Password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters (emoji and non-English letters count as more than one)`,
      400
    );
  }

  const cleanUsername = normalize(username);
  const cleanEmail = normalize(email);
  await userRepo.validateFields({ username: cleanUsername, email: cleanEmail });

  if (await userRepo.existsByUsername(cleanUsername)) {
    throw new AppError('Username already taken', 409);
  }
  if (await userRepo.existsByEmail(cleanEmail)) {
    throw new AppError('Email already registered', 409);
  }

  await sendCode(cleanEmail, 'signup', {
    username: cleanUsername,
    password: await bcrypt.hash(password, SALT_ROUNDS),
  });
  return { email: cleanEmail };
};

export const verifyRegister = async (input) => {
  const entry = await checkCode(input, 'signup');
  const user = await userRepo.createUser({
    username: entry.username,
    email: entry.email,
    password: entry.password,
  });
  const token = await createSessionFor(user);
  return { user: toPublicUser(user), token };
};

export const login = async ({ email, password }) => {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Email and password are required', 400);
  }

  const user = await userRepo.findByEmailWithPassword(normalize(email));
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Invalid email or password', 401);
  }

  await sendCode(user.email, 'login', { user: user._id });
  return { email: user.email };
};

export const verifyLogin = async (input) => {
  const entry = await checkCode(input, 'login');
  const user = await userRepo.findById(entry.user);
  const token = await createSessionFor(user);
  return { user: toPublicUser(user), token };
};

export const logout = async (token) => (token ? sessionRepo.deleteSession(hashToken(token)) : null);

export const getActiveSession = async (token) => {
  if (!token) return null;
  const session = await sessionRepo.findActiveSessionWithUser(hashToken(token));
  return session?.user ? session : null;
};

export const getUserBySessionToken = async (token) => (await getActiveSession(token))?.user ?? null;
