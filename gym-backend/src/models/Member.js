// ============================================
// MEMBER MODEL - GYM MEMBER PROFILE
// ============================================

// Import Mongoose
const mongoose = require('mongoose');


// ============================================
// MEMBER SCHEMA DEFINITION
// ============================================

/**
 * Member Schema
 * Represents gym-specific data for members
 * Separate from User (identity layer)
 */
const memberSchema = new mongoose.Schema(
  {
    // Link to User (identity)
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true, // One user can only have one member profile
      index: true
    },

    // Multi-tenancy
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization ID is required'],
      index: true
    },

    // Membership Details
    membershipStatus: {
      type: String,
      enum: {
        values: ['active', 'paused', 'expired'],
        message: '{VALUE} is not a valid membership status'
      },
      default: 'active',
      index: true
    },

    membershipType: {
      type: String,
      enum: {
        values: ['monthly', 'quarterly', 'yearly'],
        message: '{VALUE} is not a valid membership type'
      },
      default: 'monthly'
    },

    subscriptionStart: {
      type: Date,
      default: Date.now
    },

    subscriptionEnd: {
      type: Date,
      required: [true, 'Subscription end date is required']
    },

    // Trainer Assignment
    assignedTrainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // References the trainer's User document
      default: null,
      index: true
    },

    // Biometrics
    height: {
      type: Number, // in cm
      min: [50, 'Height must be at least 50 cm'],
      max: [300, 'Height cannot exceed 300 cm'],
      default: null
    },

    initialWeight: {
      type: Number, // in kg
      min: [20, 'Weight must be at least 20 kg'],
      max: [500, 'Weight cannot exceed 500 kg'],
      default: null
    },

    bloodGroup: {
      type: String,
      enum: {
        values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''],
        message: '{VALUE} is not a valid blood group'
      },
      default: ''
    },

    medicalConditions: {
      type: [String],
      default: []
    },

    // Emergency Contact
    emergencyContact: {
      name: {
        type: String,
        default: ''
      },
      phone: {
        type: String,
        default: ''
      },
      relationship: {
        type: String,
        default: ''
      }
    },

    // Soft Delete
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

     memberCode: {
      type: Number,
      min: [1000, 'Member code must be 4 digits'],
      max: [9999, 'Member code cannot exceed 4 digits'],
      default: null
    },

    // Demo protection: seeded records cannot be edited/deleted by demo users
    isSeeded: {
      type: Boolean,
      default: false
    }
    
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    collection: 'members'
  }
);


// ============================================
// INDEXES
// ============================================

/**
 * Compound index: orgId + membershipStatus + isActive
 * Optimizes queries like "find all active members in Gym A"
 */
memberSchema.index({ orgId: 1, memberCode: 1 }, { unique: true, sparse: true })
memberSchema.index({ orgId: 1, membershipStatus: 1, isActive: 1 });

/**
 * Compound index: orgId + assignedTrainerId
 * Optimizes queries like "find all members assigned to Trainer X"
 */
memberSchema.index({ orgId: 1, assignedTrainerId: 1 });


// ============================================
// VIRTUAL PROPERTIES
// ============================================

/**
 * Virtual: daysUntilExpiry
 * Calculates days remaining until membership expires
 */
memberSchema.virtual('daysUntilExpiry').get(function() {
  if (!this.subscriptionEnd) return null;
  
  const today = new Date();
  const expiryDate = new Date(this.subscriptionEnd);
  const diffTime = expiryDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays;
});

/**
 * Virtual: isExpired
 * Checks if membership has expired
 */
memberSchema.virtual('isExpired').get(function() {
  if (!this.subscriptionEnd) return false;
  return new Date() > new Date(this.subscriptionEnd);
});


// ============================================
// INSTANCE METHODS
// ============================================

/**
 * Method: Check if member can access gym
 * @returns {Boolean}
 */
memberSchema.methods.canAccessGym = function() {
  return this.isActive && this.membershipStatus === 'active' && !this.isExpired;
};

/**
 * Method: Pause membership
 */
memberSchema.methods.pauseMembership = async function() {
  this.membershipStatus = 'paused';
  return this.save();
};

/**
 * Method: Resume membership
 */
memberSchema.methods.resumeMembership = async function() {
  if (this.isExpired) {
    throw new Error('Cannot resume expired membership. Please renew.');
  }
  this.membershipStatus = 'active';
  return this.save();
};

/**
 * Method: Extend membership
 * @param {Number} days - Number of days to extend
 */
memberSchema.methods.extendMembership = async function(days) {
  const currentEnd = new Date(this.subscriptionEnd);
  currentEnd.setDate(currentEnd.getDate() + days);
  this.subscriptionEnd = currentEnd;
  
  // Reactivate if expired
  if (this.membershipStatus === 'expired') {
    this.membershipStatus = 'active';
  }
  
  return this.save();
};


// ============================================
// STATIC METHODS
// ============================================

/**
 * Static: Find all active members in an organization
 * @param {String} orgId - Organization ID
 * @returns {Promise<Array>}
 */
memberSchema.statics.findActiveByOrg = function(orgId) {
  return this.find({ 
    orgId, 
    isActive: true,
    membershipStatus: 'active'
  }).populate('userId', 'name email')
    .populate('assignedTrainerId', 'name');
};

/**
 * Static: Find members by trainer
 * @param {String} trainerId - Trainer's User ID
 * @returns {Promise<Array>}
 */
memberSchema.statics.findByTrainer = function(trainerId) {
  return this.find({ 
    assignedTrainerId: trainerId,
    isActive: true
  }).populate('userId', 'name email');
};

/**
 * Static: Find expiring memberships
 * @param {String} orgId - Organization ID
 * @param {Number} daysThreshold - Days before expiry (default: 7)
 * @returns {Promise<Array>}
 */
memberSchema.statics.findExpiringSoon = function(orgId, daysThreshold = 7) {
  const today = new Date();
  const futureDate = new Date();
  futureDate.setDate(today.getDate() + daysThreshold);
  
  return this.find({
    orgId,
    isActive: true,
    membershipStatus: 'active',
    subscriptionEnd: {
      $gte: today,
      $lte: futureDate
    }
  }).populate('userId', 'name email');
};


// ============================================
// MIDDLEWARE (Hooks)
// ============================================

/**
 * Pre-save Hook: Auto-update membership status based on expiry
 */
memberSchema.pre('save', function(next) {
  // Check if subscription has expired
  if (this.subscriptionEnd && new Date() > new Date(this.subscriptionEnd)) {
    if (this.membershipStatus !== 'paused') {
      this.membershipStatus = 'expired';
    }
  }
  next();
});


// ============================================
// QUERY HELPERS
// ============================================

/**
 * Query Helper: Filter by active status
 */
memberSchema.query.active = function() {
  return this.where({ isActive: true });
};

/**
 * Query Helper: Filter by organization
 */
memberSchema.query.byOrg = function(orgId) {
  return this.where({ orgId });
};

/**
 * Query Helper: Filter by membership status
 */
memberSchema.query.byStatus = function(status) {
  return this.where({ membershipStatus: status });
};


// ============================================
// EXPORT MODEL
// ============================================

const Member = mongoose.model('Member', memberSchema);

module.exports = Member;