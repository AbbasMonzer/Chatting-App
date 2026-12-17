import AppError from '../utils/AppError.js';

// Slows down password guessing: after `max` failed tries (answers with status 401)
// from one address, that address must wait until its window of `windowMs` ends.
// A successful login doesn't reset the count, or an attacker could reset it with their own account.
// req.ip is the visitor's address; behind a proxy (when deployed) set app.set('trust proxy', 1),
// or every visitor gets the proxy's address and they all share one count.
// shortcut: counts live in this server's memory (lost on restart, not shared between servers); move them to a store like Redis if you run several servers
const limitFailedAttempts = ({ max, windowMs }) => {
  const failures = new Map(); // ip -> { count, resetAt }

  // Forget windows that ended, so the map doesn't grow forever
  setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of failures) {
      if (entry.resetAt <= now) failures.delete(ip);
    }
  }, windowMs).unref(); // unref: this timer alone doesn't keep Node running

  return (req, res, next) => {
    const entry = failures.get(req.ip);
    if (entry && entry.resetAt > Date.now() && entry.count >= max) {
      const minutes = Math.ceil((entry.resetAt - Date.now()) / 60000);
      throw new AppError(`Too many failed attempts. Try again in ${minutes} min`, 429);
    }

    // Count this try once its answer is known
    res.on('finish', () => {
      if (res.statusCode !== 401) return;
      const current = failures.get(req.ip);
      if (current && current.resetAt > Date.now()) current.count += 1;
      else failures.set(req.ip, { count: 1, resetAt: Date.now() + windowMs });
    });
    next();
  };
};

export default limitFailedAttempts;
