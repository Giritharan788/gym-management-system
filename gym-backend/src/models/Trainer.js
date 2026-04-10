// ============================================
// TRAINER MODEL - GYM TRAINER PROFILE
// ============================================

// Import Mongoose
const mongoose = require('mongoose');


// ============================================
// TRAINER SCHEMA DEFINITION
// ============================================

/**
 * Trainer Schema
 * Represents trainer-specific data
 * Separate from User (identity layer)
 */
const trainerSchema = new mongoose.Schema(
  {
    // Link to User (identity)
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      unique: true, // One user can only have one trainer profile
      index: true
    },

    // Multi-tenancy
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization ID is required'],
      index: true
    },

    // Professional Information
    specialization: {
      type: [String],
      default: [],
      validate: {
        validator: function(arr) {
          return arr.length > 0;
        },
        message: 'At least one specialization is required'
      }
    },

    certifications: {
      type: [String],
      default: []
    },

    experience: {
      type: Number, // Years of experience
      min: [0, 'Experience cannot be negative'],
      max: [50, 'Experience cannot exceed 50 years'],
      default: 0
    },

    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
      default: ''
    },

    // Work Details
    employmentType: {
      type: String,
      enum: {
        values: ['full-time', 'part-time', 'contract'],
        message: '{VALUE} is not a valid employment type'
      },
      default: 'full-time'
    },

    joinDate: {
      type: Date,
      default: Date.now
    },

    hourlyRate: {
      type: Number, // Optional - for payment tracking
      min: [0, 'Hourly rate cannot be negative'],
      default: null
    },

    // Capacity Management
    maxMembers: {
      type: Number,
      required: [true, 'Maximum member capacity is required'],
      min: [1, 'Maximum members must be at least 1'],
      max: [100, 'Maximum members cannot exceed 100'],
      default: 20
    },

    currentMembers: {
      type: Number,
      default: 0,
      min: [0, 'Current members cannot be negative']
    },

    // Soft Delete
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

    // Reception check-in code (4-digit)
    trainerCode: {
      type: Number,
      default: null,
      index: true
    },

    // Demo protection
    isSeeded: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    collection: 'trainers'
  }
);


// ============================================
// INDEXES
// ============================================

/**
 * Compound index: orgId + isActive
 * Optimizes queries for active trainers in organization
 */
trainerSchema.index({ orgId: 1, isActive: 1 });

/**
 * Index on specialization for filtering
 */
trainerSchema.index({ specialization: 1 });


// ============================================
// VIRTUAL PROPERTIES
// ============================================

/**
 * Virtual: availableCapacity
 * Calculates remaining member slots
 */
trainerSchema.virtual('availableCapacity').get(function() {
  return this.maxMembers - this.currentMembers;
});

/**
 * Virtual: isAtCapacity
 * Checks if trainer has reached maximum members
 */
trainerSchema.virtual('isAtCapacity').get(function() {
  return this.currentMembers >= this.maxMembers;
});

/**
 * Virtual: capacityPercentage
 * Returns capacity utilization as percentage
 */
trainerSchema.virtual('capacityPercentage').get(function() {
  if (this.maxMembers === 0) return 0;
  return Math.round((this.currentMembers / this.maxMembers) * 100);
});

/**
 * Virtual: yearsOfService
 * Calculates years since joining
 */
trainerSchema.virtual('yearsOfService').get(function() {
  const now = new Date();
  const join = new Date(this.joinDate);
  const years = (now - join) / (1000 * 60 * 60 * 24 * 365.25);
  return Math.floor(years * 10) / 10; // Round to 1 decimal
});


// ============================================
// INSTANCE METHODS
// ============================================

/**
 * Method: Check if trainer can accept more members
 * @returns {Boolean}
 */
trainerSchema.methods.canAcceptMembers = function() {
  return this.isActive && this.currentMembers < this.maxMembers;
};

/**
 * Method: Add a member to trainer's count
 */
trainerSchema.methods.addMember = async function() {
  if (this.isAtCapacity) {
    throw new Error('Trainer has reached maximum capacity');
  }
  this.currentMembers += 1;
  return this.save();
};

/**
 * Method: Remove a member from trainer's count
 */
trainerSchema.methods.removeMember = async function() {
  if (this.currentMembers > 0) {
    this.currentMembers -= 1;
    return this.save();
  }
  throw new Error('Current members count is already 0');
};

/**
 * Method: Check if trainer has specific specialization
 * @param {String} spec - Specialization to check
 * @returns {Boolean}
 */
trainerSchema.methods.hasSpecialization = function(spec) {
  return this.specialization.includes(spec);
};


// ============================================
// STATIC METHODS
// ============================================

/**
 * Static: Find all active trainers in an organization
 * @param {String} orgId - Organization ID
 * @returns {Promise<Array>}
 */
trainerSchema.statics.findActiveByOrg = function(orgId) {
  return this.find({ 
    orgId, 
    isActive: true 
  })
    .populate('userId', 'name email')
    .sort({ createdAt: -1 });
};

/**
 * Static: Find trainers by specialization
 * @param {String} orgId - Organization ID
 * @param {String} specialization - Specialization to filter by
 * @returns {Promise<Array>}
 */
trainerSchema.statics.findBySpecialization = function(orgId, specialization) {
  return this.find({
    orgId,
    isActive: true,
    specialization: specialization
  }).populate('userId', 'name email');
};

/**
 * Static: Find trainers with available capacity
 * @param {String} orgId - Organization ID
 * @returns {Promise<Array>}
 */
trainerSchema.statics.findAvailable = function(orgId) {
  return this.find({
    orgId,
    isActive: true,
    $expr: { $lt: ['$currentMembers', '$maxMembers'] }
  }).populate('userId', 'name email');
};

/**
 * Static: Get trainer statistics
 * @param {String} orgId - Organization ID
 * @returns {Promise<Object>}
 */
trainerSchema.statics.getStats = async function(orgId) {
  const trainers = await this.find({ orgId, isActive: true });
  
  const totalTrainers = trainers.length;
  const totalCapacity = trainers.reduce((sum, t) => sum + t.maxMembers, 0);
  const totalAssigned = trainers.reduce((sum, t) => sum + t.currentMembers, 0);
  const availableSlots = totalCapacity - totalAssigned;
  const avgCapacityUsage = totalCapacity > 0 
    ? Math.round((totalAssigned / totalCapacity) * 100) 
    : 0;

  // Get specializations breakdown
  const specializationMap = {};
  trainers.forEach(trainer => {
    trainer.specialization.forEach(spec => {
      specializationMap[spec] = (specializationMap[spec] || 0) + 1;
    });
  });

  return {
    totalTrainers,
    totalCapacity,
    totalAssigned,
    availableSlots,
    avgCapacityUsage,
    specializations: specializationMap,
    fullTimeTrainers: trainers.filter(t => t.employmentType === 'full-time').length,
    partTimeTrainers: trainers.filter(t => t.employmentType === 'part-time').length,
    contractTrainers: trainers.filter(t => t.employmentType === 'contract').length
  };
};


// ============================================
// MIDDLEWARE (Hooks)
// ============================================

/**
 * Pre-save Hook: Ensure currentMembers doesn't exceed maxMembers
 */
trainerSchema.pre('save', function(next) {
  if (this.currentMembers > this.maxMembers) {
    return next(new Error('Current members cannot exceed maximum capacity'));
  }
  next();
});


// ============================================
// QUERY HELPERS
// ============================================

/**
 * Query Helper: Filter by active status
 */
trainerSchema.query.active = function() {
  return this.where({ isActive: true });
};

/**
 * Query Helper: Filter by organization
 */
trainerSchema.query.byOrg = function(orgId) {
  return this.where({ orgId });
};

/**
 * Query Helper: Filter by employment type
 */
trainerSchema.query.byEmploymentType = function(type) {
  return this.where({ employmentType: type });
};


// ============================================
// EXPORT MODEL
// ============================================

const Trainer = mongoose.model('Trainer', trainerSchema);

module.exports = Trainer;