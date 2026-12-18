import AppError from '../utils/AppError.js';

const limitFailedAttempts = ({ max, windowMs }) => {
  const failures = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of failures) {
      if (entry.resetAt <= now) failures.delete(ip);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const entry = failures.get(req.ip);
    if (entry && entry.resetAt > Date.now() && entry.count >= max) {
      const minutes = Math.ceil((entry.resetAt - Date.now()) / 60000);
      throw new AppError(`Too many failed attempts. Try again in ${minutes} min`, 429);
    }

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
