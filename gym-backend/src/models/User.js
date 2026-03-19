// ============================================
// USER MODEL - IDENTITY LAYER
// ============================================

// Import Mongoose
const mongoose = require('mongoose');


// ============================================
// USER SCHEMA DEFINITION
// ============================================

/**
 * User Schema
 * Represents the authentication and identity layer
 * Separate from domain-specific data (Member/Trainer profiles)
 */
const userSchema = new mongoose.Schema(
  {
    // Basic Information
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },

    // Authentication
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
      select: false // Don't include password in queries by default (security)
    },

    // Authorization
    role: {
      type: String,
      enum: {
        values: ['admin', 'trainer', 'member'],
        message: '{VALUE} is not a valid role'
      },
      required: [true, 'Role is required'],
      default: 'member'
    },

    // Multi-Tenancy (Organization/Gym)
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization ID is required'],
      index: true // Create index for faster queries
    },

    // Soft Delete Flag
    isActive: {
      type: Boolean,
      default: true,
      index: true // Index for filtering active/inactive users
    },

    // Optional: Last Login Tracking
    lastLogin: {
      type: Date,
      default: null
    }
  },
  {
    // Schema Options
    timestamps: true, // Automatically adds createdAt and updatedAt fields
    collection: 'users' // Explicit collection name (optional, defaults to 'users')
  }
);


// ============================================
// INDEXES (for Query Performance)
// ============================================

/**
 * Compound Index: orgId + email
 * Ensures emails are unique WITHIN an organization (not globally)
 * Allows different gyms to have users with the same email
 */
userSchema.index({ orgId: 1, email: 1 }, { unique: true });

/**
 * Compound Index: orgId + role + isActive
 * Optimizes common queries like "find all active trainers in Gym A"
 */
userSchema.index({ orgId: 1, role: 1, isActive: 1 });


// ============================================
// VIRTUAL PROPERTIES
// ============================================

/**
 * Virtual: fullName
 * Example: If we later split name into firstName and lastName,
 * this virtual would combine them
 * (Not needed now, but showing the concept)
 */
// userSchema.virtual('fullName').get(function() {
//   return `${this.firstName} ${this.lastName}`;
// });


// ============================================
// INSTANCE METHODS
// ============================================

/**
 * Method: Check if user has a specific role
 * @param {String} role - Role to check
 * @returns {Boolean}
 */
userSchema.methods.hasRole = function(role) {
  return this.role === role;
};

/**
 * Method: Check if user is active
 * @returns {Boolean}
 */
userSchema.methods.isActiveUser = function() {
  return this.isActive === true;
};


// ============================================
// STATIC METHODS
// ============================================

/**
 * Static: Find active users by role and organization
 * @param {String} orgId - Organization ID
 * @param {String} role - User role
 * @returns {Promise<Array>}
 */
userSchema.statics.findActiveByRole = function(orgId, role) {
  return this.find({ 
    orgId, 
    role, 
    isActive: true 
  });
};

/**
 * Static: Count active users in an organization
 * @param {String} orgId - Organization ID
 * @returns {Promise<Number>}
 */
userSchema.statics.countActiveUsers = function(orgId) {
  return this.countDocuments({ 
    orgId, 
    isActive: true 
  });
};


// ============================================
// MIDDLEWARE (Hooks)
// ============================================

/**
 * Pre-save Hook: Update lastLogin timestamp
 * (This would be called explicitly, not automatically)
 */
userSchema.methods.updateLastLogin = async function() {
  this.lastLogin = new Date();
  return this.save();
};

/**
 * Pre-save Hook: Prevent email from being changed after creation
 * (Security: Email is the primary identifier)
 */
userSchema.pre('save', function(next) {
  if (!this.isNew && this.isModified('email')) {
    const error = new Error('Email cannot be changed after account creation');
    return next(error);
  }
  next();
});


// ============================================
// QUERY HELPERS
// ============================================

/**
 * Query Helper: Only return active users
 */
userSchema.query.active = function() {
  return this.where({ isActive: true });
};

/**
 * Query Helper: Filter by organization
 */
userSchema.query.byOrg = function(orgId) {
  return this.where({ orgId });
};

// Usage example:
// User.find().active().byOrg(orgId);


// ============================================
// EXPORT MODEL
// ============================================

/**
 * Create and export the User model
 * First argument: Model name (singular, capitalized)
 * Second argument: Schema
 * Mongoose automatically creates a 'users' collection (pluralized, lowercase)
 */
const User = mongoose.model('User', userSchema);

module.exports = User;