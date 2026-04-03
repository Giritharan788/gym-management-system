// ============================================
// SUPER ADMIN MODEL - PLATFORM MANAGEMENT LAYER
// ============================================
// Completely isolated from the User model.
// SuperAdmins have NO orgId — they manage the
// entire platform, not a single tenant.
// ============================================

const mongoose = require('mongoose');

const superAdminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address'
      ]
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false
    },

    lastLogin: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'superadmins'
  }
);

// ============================================
// INSTANCE METHODS
// ============================================

superAdminSchema.methods.updateLastLogin = async function () {
  this.lastLogin = new Date();
  return this.save();
};

// ============================================
// EXPORT
// ============================================

const SuperAdmin = mongoose.model('SuperAdmin', superAdminSchema);

module.exports = SuperAdmin;
