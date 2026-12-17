export const SESSION_COOKIE_NAME = 'sid';
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export const sessionCookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read it
  sameSite: 'lax', // not sent on requests started by other websites
  secure: process.env.NODE_ENV === 'production', // HTTPS only in production
  path: '/',
};
