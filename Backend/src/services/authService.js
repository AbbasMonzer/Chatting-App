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
const MAX_PASSWORD_LENGTH = 72; // bcrypt ignores anything past 72 bytes

const CODE_MINUTES = 10; // how long an emailed code works
const RESEND_WAIT_MS = 60 * 1000; // one code email a minute per address, so nobody can flood an inbox
// shortcut: no limit on how many different addresses one visitor can send codes to; add a per-address limiter (like limitFailedAttempts) if someone abuses it
const MAX_CODE_TRIES = 5; // then the code stops working, so it can't be guessed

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

// Emails a new 6-digit code. `details` are saved with it: who is signing up or logging in.
const sendCode = async (email, purpose, details) => {
  const last = await emailCodeRepo.findCode(email, purpose);
  if (last && Date.now() - last.sentAt < RESEND_WAIT_MS) {
    throw new AppError('We just emailed you a code. Wait a minute before asking for another', 429);
  }

  const code = crypto.randomInt(1_000_000).toString().padStart(6, '0'); // 000000 to 999999
  const saved = await emailCodeRepo.saveCode({
    email,
    purpose,
    ...details,
    // bcrypt like passwords, not sha256 like session tokens: a million possible codes are quick to try against a plain hash
    codeHash: await bcrypt.hash(code, SALT_ROUNDS),
    tries: 0,
    sentAt: new Date(),
    expiresAt: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
  });

  try {
    await sendEmail({ to: email, ...codeEmails[purpose](code) });
  } catch (err) {
    console.error('Sending an email failed:', err);
    await emailCodeRepo.deleteCode(saved._id); // so they can ask again right away
    throw new AppError("We couldn't send the email. Try again in a moment", 503);
  }
};

// Checks a typed code. A right code is used up, and what was saved with it is returned.
const checkCode = async ({ email, code }, purpose) => {
  if (typeof email !== 'string' || typeof code !== 'string') {
    throw new AppError('Email and code are required', 400);
  }
  const entry = await emailCodeRepo.addTry(normalize(email), purpose, MAX_CODE_TRIES);
  if (!entry) throw new AppError('This code no longer works. Ask for a new one', 400);
  // 401, like a wrong password, so the login limiter counts wrong codes too
  if (!(await bcrypt.compare(code.trim(), entry.codeHash))) throw new AppError('Wrong code', 401);

  await emailCodeRepo.deleteCode(entry._id); // a code works only once
  return entry;
};

// Step 1 of signing up: checks the details and emails a code. The account is only created in
// step 2, with that code, so nobody can sign up with an email address that isn't theirs.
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
  // The User rules (e.g. username length) are checked now, before we email anyone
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

// Step 2 of signing up: the right code creates the account and logs in
export const verifyRegister = async (input) => {
  const entry = await checkCode(input, 'signup');
  // If someone took the username in the meantime, the database refuses the duplicate (409)
  const user = await userRepo.createUser({
    username: entry.username,
    email: entry.email,
    password: entry.password,
  });
  const token = await createSessionFor(user);
  return { user: toPublicUser(user), token };
};

// Step 1 of logging in: checks the password and emails a code
export const login = async ({ email, password }) => {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError('Email and password are required', 400);
  }

  const user = await userRepo.findByEmailWithPassword(normalize(email));
  // Same message either way, so nobody can find out which emails are registered
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Invalid email or password', 401);
  }

  await sendCode(user.email, 'login', { user: user._id });
  return { email: user.email };
};

// Step 2 of logging in: the right code logs in
export const verifyLogin = async (input) => {
  const entry = await checkCode(input, 'login');
  const user = await userRepo.findById(entry.user);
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
