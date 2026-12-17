import mongoose from 'mongoose';

// A private chat between two users
const conversationSchema = new mongoose.Schema(
  {
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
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
