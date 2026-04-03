// ============================================
// USER MODEL - IDENTITY LAYER
// ============================================

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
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
      minlength: [8, 'Password must be at least 8 characters long'],
      select: false
    },

    role: {
      type: String,
      enum: {
        values: ['superadmin', 'admin', 'trainer', 'member'],
        message: '{VALUE} is not a valid role'
      },
      required: [true, 'Role is required'],
      default: 'member'
    },

    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [
        function () {
          return this.role !== 'superadmin';
        },
        'Organization ID is required'
      ],
      index: true
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

    isDemo: {
      type: Boolean,
      default: false
    },

    lastLogin: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'users'
  }
);

// ============================================
// INDEXES
// ============================================

userSchema.index({ orgId: 1, email: 1 }, { unique: true, partialFilterExpression: { orgId: { $exists: true } } });
userSchema.index({ orgId: 1, role: 1, isActive: 1 });

// ============================================
// INSTANCE METHODS
// ============================================

userSchema.methods.hasRole = function(role) {
  return this.role === role;
};

userSchema.methods.isActiveUser = function() {
  return this.isActive === true;
};

userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  return this.save();
};

// ============================================
// STATIC METHODS
// ============================================

userSchema.statics.findActiveByRole = function(orgId, role) {
  return this.find({ orgId, role, isActive: true });
};

userSchema.statics.countActiveUsers = function(orgId) {
  return this.countDocuments({ orgId, isActive: true });
};

// ============================================
// QUERY HELPERS
// ============================================

userSchema.query.active = function() {
  return this.where({ isActive: true });
};

userSchema.query.byOrg = function(orgId) {
  return this.where({ orgId });
};

const User = mongoose.model('User', userSchema);

module.exports = User;