import mongoose from 'mongoose';

// A chat: private between two users, or a group with a name and an admin
const conversationSchema = new mongoose.Schema(
  {
    // In the order people joined: if a group's admin leaves, the first one left takes over
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
    isGroup: { type: Boolean, default: false },
    // Groups only:
    name: {
      type: String,
      trim: true,
      maxlength: [50, 'Group name must be at most 50 characters'],
    },
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // may rename it, add and remove people
    // A copy of the newest message, so the chat list doesn't need to load every message
    lastMessage: {
      text: String,
      sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      createdAt: Date,
    },
  },
  { timestamps: true } // updatedAt changes on every new message, so we can sort by it
);

// Finding "my conversations, newest first" is the most common query
conversationSchema.index({ participants: 1, updatedAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

export default Conversation;
