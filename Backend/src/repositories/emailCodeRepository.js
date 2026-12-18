import EmailCode from '../models/EmailCode.js';

export const findCode = (email, purpose) => EmailCode.findOne({ email, purpose });

// Saves a new code, replacing any older one for the same email and purpose
export const saveCode = (data) =>
  EmailCode.findOneAndReplace({ email: data.email, purpose: data.purpose }, data, {
    upsert: true,
    returnDocument: 'after',
    runValidators: true,
  });

// Counts one more try and returns the code, or null if it expired or its tries are used up.
// The try is counted before the code is checked, so sending many guesses at once gets no extra tries.
export const addTry = (email, purpose, maxTries) =>
  EmailCode.findOneAndUpdate(
    { email, purpose, tries: { $lt: maxTries }, expiresAt: { $gt: new Date() } },
    { $inc: { tries: 1 } },
    { returnDocument: 'after' }
  );

export const deleteCode = (id) => EmailCode.deleteOne({ _id: id });
