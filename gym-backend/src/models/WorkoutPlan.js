// ============================================
// WORKOUT PLAN MODEL - FLEXIBLE WORKOUT PLANS
// ============================================

// Import Mongoose
const mongoose = require('mongoose');


// ============================================
// WORKOUT PLAN SCHEMA DEFINITION
// ============================================

/**
 * Workout Plan Schema
 * Flexible free-form workout plans created by trainers
 * Each day has a name and free-text workout description
 */
const workoutPlanSchema = new mongoose.Schema(
  {
    // Member Reference
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Member ID is required'],
      index: true
    },

    // Trainer who created the plan
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Trainer ID is required'],
      index: true
    },

    // Multi-tenancy
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization ID is required'],
      index: true
    },

    // Plan Name/Title
    planName: {
      type: String,
      required: [true, 'Plan name is required'],
      trim: true,
      maxlength: [100, 'Plan name cannot exceed 100 characters']
    },

    // Flexible Days Array
    days: [
      {
        dayNumber: {
          type: Number,
          required: [true, 'Day number is required'],
          min: [1, 'Day number must be at least 1'],
          max: [7, 'Day number cannot exceed 7']
        },
        dayName: {
          type: String,
          required: [true, 'Day name is required'],
          trim: true,
          maxlength: [100, 'Day name cannot exceed 100 characters']
        },
        workout: {
          type: String,
          required: [true, 'Workout description is required'],
          maxlength: [5000, 'Workout description cannot exceed 5000 characters']
        }
      }
    ],

    // General Notes/Instructions
    generalNotes: {
      type: String,
      default: '',
      maxlength: [2000, 'General notes cannot exceed 2000 characters']
    },

    // Status
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

    // Track when plan was last updated
    lastUpdatedAt: {
      type: Date,
      default: Date.now
    },

    // Demo protection
    isSeeded: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    collection: 'workoutplans'
  }
);


// ============================================
// INDEXES
// ============================================

/**
 * Compound index: orgId + memberId + isActive
 * Optimizes queries for active plans of a member
 */
workoutPlanSchema.index({ orgId: 1, memberId: 1, isActive: 1 });

/**
 * Compound index: orgId + trainerId + isActive
 * Optimizes queries for plans created by a trainer
 */
workoutPlanSchema.index({ orgId: 1, trainerId: 1, isActive: 1 });


// ============================================
// VIRTUAL PROPERTIES
// ============================================

/**
 * Virtual: numberOfDays
 * Returns total number of days in the plan
 */
workoutPlanSchema.virtual('numberOfDays').get(function() {
  return this.days.length;
});

/**
 * Virtual: daysSinceCreated
 * Returns how many days since plan was created
 */
workoutPlanSchema.virtual('daysSinceCreated').get(function() {
  const now = new Date();
  const created = new Date(this.createdAt);
  const diffTime = now - created;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

/**
 * Virtual: daysSinceUpdated
 * Returns how many days since plan was last updated
 */
workoutPlanSchema.virtual('daysSinceUpdated').get(function() {
  const now = new Date();
  const updated = new Date(this.lastUpdatedAt);
  const diffTime = now - updated;
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});


// ============================================
// INSTANCE METHODS
// ============================================

/**
 * Method: Mark plan as updated
 * Updates the lastUpdatedAt timestamp
 */
workoutPlanSchema.methods.markAsUpdated = async function() {
  this.lastUpdatedAt = new Date();
  return this.save();
};

/**
 * Method: Deactivate plan
 * Sets isActive to false (soft delete)
 */
workoutPlanSchema.methods.deactivate = async function() {
  this.isActive = false;
  return this.save();
};

/**
 * Method: Activate plan
 * Sets isActive to true
 */
workoutPlanSchema.methods.activate = async function() {
  this.isActive = true;
  return this.save();
};


// ============================================
// STATIC METHODS
// ============================================

/**
 * Static: Find active plan for a member
 * @param {String} memberId - Member ID
 * @returns {Promise<Object>}
 */
workoutPlanSchema.statics.findActivePlanByMember = function(memberId) {
  return this.findOne({ 
    memberId, 
    isActive: true 
  })
    .populate('memberId', 'userId')
    .populate({
      path: 'memberId',
      populate: {
        path: 'userId',
        select: 'name email'
      }
    })
    .populate('trainerId', 'name email');
};

/**
 * Static: Find all plans created by a trainer
 * @param {String} trainerId - Trainer's User ID
 * @param {Boolean} activeOnly - Filter for active plans only
 * @returns {Promise<Array>}
 */
workoutPlanSchema.statics.findByTrainer = function(trainerId, activeOnly = true) {
  const query = { trainerId };
  if (activeOnly) {
    query.isActive = true;
  }
  
  return this.find(query)
    .populate('memberId', 'userId')
    .populate({
      path: 'memberId',
      populate: {
        path: 'userId',
        select: 'name email'
      }
    })
    .populate('trainerId', 'name email')
    .sort({ updatedAt: -1 });
};

/**
 * Static: Find all plans in organization
 * @param {String} orgId - Organization ID
 * @param {Boolean} activeOnly - Filter for active plans only
 * @returns {Promise<Array>}
 */
workoutPlanSchema.statics.findByOrg = function(orgId, activeOnly = true) {
  const query = { orgId };
  if (activeOnly) {
    query.isActive = true;
  }
  
  return this.find(query)
    .populate('memberId', 'userId')
    .populate({
      path: 'memberId',
      populate: {
        path: 'userId',
        select: 'name email'
      }
    })
    .populate('trainerId', 'name email')
    .sort({ updatedAt: -1 });
};

/**
 * Static: Deactivate old plan and activate new one for member
 * Ensures only one active plan per member
 * @param {String} memberId - Member ID
 * @param {String} newPlanId - New plan ID to activate
 * @returns {Promise<void>}
 */
workoutPlanSchema.statics.replaceActivePlan = async function(memberId, newPlanId) {
  // Deactivate all existing plans for this member
  await this.updateMany(
    { memberId, isActive: true },
    { isActive: false }
  );
  
  // Activate the new plan
  await this.findByIdAndUpdate(newPlanId, { isActive: true });
};


// ============================================
// MIDDLEWARE (Hooks)
// ============================================

/**
 * Pre-save Hook: Validate days array
 */
workoutPlanSchema.pre('save', function(next) {
  // Ensure at least one day is provided
  if (!this.days || this.days.length === 0) {
    return next(new Error('At least one workout day is required'));
  }
  
  // Ensure day numbers are unique
  const dayNumbers = this.days.map(d => d.dayNumber);
  const uniqueDayNumbers = new Set(dayNumbers);
  if (dayNumbers.length !== uniqueDayNumbers.size) {
    return next(new Error('Day numbers must be unique'));
  }
  
  next();
});

/**
 * Pre-save Hook: Update lastUpdatedAt on modification
 */
workoutPlanSchema.pre('save', function(next) {
  if (this.isModified() && !this.isNew) {
    this.lastUpdatedAt = new Date();
  }
  next();
});


// ============================================
// QUERY HELPERS
// ============================================

/**
 * Query Helper: Filter by active status
 */
workoutPlanSchema.query.active = function() {
  return this.where({ isActive: true });
};

/**
 * Query Helper: Filter by organization
 */
workoutPlanSchema.query.byOrg = function(orgId) {
  return this.where({ orgId });
};

/**
 * Query Helper: Filter by member
 */
workoutPlanSchema.query.byMember = function(memberId) {
  return this.where({ memberId });
};

/**
 * Query Helper: Filter by trainer
 */
workoutPlanSchema.query.byTrainer = function(trainerId) {
  return this.where({ trainerId });
};


// ============================================
// EXPORT MODEL
// ============================================

const WorkoutPlan = mongoose.model('WorkoutPlan', workoutPlanSchema);

module.exports = WorkoutPlan;