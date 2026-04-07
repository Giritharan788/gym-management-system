// ============================================
// DIET PLAN MODEL - NUTRITION PLANS
// ============================================

const mongoose = require('mongoose');

const dietPlanSchema = new mongoose.Schema(
  {
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Member ID is required'],
      index: true
    },

    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Trainer ID is required'],
      index: true
    },

    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization ID is required'],
      index: true
    },

    dietType: {
      type: String,
      enum: ['veg', 'nonveg'],
      required: [true, 'Diet type is required (veg or nonveg)'],
      index: true
    },

    planName: {
      type: String,
      required: [true, 'Plan name is required'],
      trim: true,
      maxlength: [100, 'Plan name cannot exceed 100 characters']
    },

    days: [
      {
        dayNumber: {
          type: Number,
          required: true,
          min: 1,
          max: 7
        },
        dayName: {
          type: String,
          required: true,
          trim: true
        },
        meals: {
          breakfast: { type: String, default: '' },
          midMorning: { type: String, default: '' },
          lunch: { type: String, default: '' },
          evening: { type: String, default: '' },
          dinner: { type: String, default: '' }
        }
      }
    ],

    generalNotes: {
      type: String,
      default: '',
      maxlength: [2000, 'General notes cannot exceed 2000 characters']
    },

    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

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
    timestamps: true,
    collection: 'dietplans'
  }
);

// Indexes
dietPlanSchema.index({ orgId: 1, memberId: 1, isActive: 1 });
dietPlanSchema.index({ orgId: 1, trainerId: 1, isActive: 1 });

// Statics
dietPlanSchema.statics.findActivePlanByMember = function(memberId) {
  return this.find({ memberId, isActive: true })
    .populate('memberId', 'userId')
    .populate({
      path: 'memberId',
      populate: { path: 'userId', select: 'name email' }
    })
    .populate('trainerId', 'name email');
};

// Instance methods
dietPlanSchema.methods.deactivate = async function() {
  this.isActive = false;
  return this.save();
};

dietPlanSchema.pre('save', function(next) {
  if (this.isModified() && !this.isNew) {
    this.lastUpdatedAt = new Date();
  }
  next();
});

const DietPlan = mongoose.model('DietPlan', dietPlanSchema);
module.exports = DietPlan;
