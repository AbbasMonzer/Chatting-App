import AppError from '../utils/AppError.js';

// Express sends every thrown error here (it knows by the 4 arguments)
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ message: err.message });
  }
  // A Mongoose schema rule failed, e.g. username too short
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(', ');
    return res.status(400).json({ message });
  }
  // A unique index rejected a duplicate (e.g. two people registering at the same moment)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'Value';
    return res.status(409).json({ message: `${field} already taken` });
  }
  // An id in the URL isn't a valid MongoDB id, e.g. /api/conversations/abc/messages
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid id' });
  }
  // The request body wasn't valid JSON
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }

  console.error(err);
  res.status(500).json({ message: 'Server error' });
};

export default errorHandler;