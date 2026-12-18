import mongoose from 'mongoose';

const emailCodeSchema = new mongoose.Schema({
  email: { type: String, required: true },
  purpose: { type: String, enum: ['signup', 'login'], required: true },
  codeHash: { type: String, required: true },
  tries: { type: Number, default: 0 },
  sentAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },

  username: String,
  password: String,
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

emailCodeSchema.index({ email: 1, purpose: 1 }, { unique: true });

const EmailCode = mongoose.model('EmailCode', emailCodeSchema);

export default EmailCode;
