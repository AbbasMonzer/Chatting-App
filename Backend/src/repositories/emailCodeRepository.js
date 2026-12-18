import EmailCode from '../models/EmailCode.js';

export const findCode = (email, purpose) => EmailCode.findOne({ email, purpose });

export const saveCode = (data) =>
  EmailCode.findOneAndReplace({ email: data.email, purpose: data.purpose }, data, {
    upsert: true,
    returnDocument: 'after',
    runValidators: true,
  });

export const addTry = (email, purpose, maxTries) =>
  EmailCode.findOneAndUpdate(
    { email, purpose, tries: { $lt: maxTries }, expiresAt: { $gt: new Date() } },
    { $inc: { tries: 1 } },
    { returnDocument: 'after' }
  );

export const deleteCode = (id) => EmailCode.deleteOne({ _id: id });
