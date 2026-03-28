// ============================================
// MESSAGE MODEL - CHAT BETWEEN MEMBER & TRAINER
// ============================================

const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },

    // Unique conversation identifier (sorted pair: memberId_trainerId)
    conversationId: {
      type: String,
      required: true,
      index: true
    },

    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    content: {
      type: String,
      required: [true, 'Message content is required'],
      maxlength: [2000, 'Message cannot exceed 2000 characters']
    },

    isRead: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    collection: 'messages'
  }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ receiverId: 1, isRead: 1 });

const Message = mongoose.model('Message', messageSchema);
module.exports = Message;
