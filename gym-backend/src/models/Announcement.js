// ============================================
// ANNOUNCEMENT MODEL
// ============================================

const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },

    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters']
    },

    content: {
      type: String,
      required: [true, 'Content is required'],
      maxlength: [2000, 'Content cannot exceed 2000 characters']
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low'
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

    expiresAt: {
      type: Date,
      default: null
    },

    // Demo protection
    isSeeded: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    collection: 'announcements'
  }
);

announcementSchema.index({ orgId: 1, isActive: 1, createdAt: -1 });

const Announcement = mongoose.model('Announcement', announcementSchema);
module.exports = Announcement;
