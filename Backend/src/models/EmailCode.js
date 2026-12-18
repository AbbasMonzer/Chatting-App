import mongoose from 'mongoose';

// A 6-digit code we emailed, waiting to be typed in to finish signing up or logging in
const emailCodeSchema = new mongoose.Schema({
  email: { type: String, required: true },
  purpose: { type: String, enum: ['signup', 'login'], required: true },
  codeHash: { type: String, required: true }, // hashed with bcrypt, like a password
  tries: { type: Number, default: 0 }, // how many times a code was typed for it
  sentAt: { type: Date, required: true },
  // MongoDB deletes the code automatically once this date passes
  expiresAt: { type: Date, required: true, expires: 0 },

  // signup: the account to create once the code is right (the password is already hashed)
  username: String,
  password: String,
  // login: who is logging in
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

// One code per email and purpose: asking again replaces the old one
emailCodeSchema.index({ email: 1, purpose: 1 }, { unique: true });

const EmailCode = mongoose.model('EmailCode', emailCodeSchema);

export default EmailCode;
