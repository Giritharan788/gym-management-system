// ============================================
// TRAINER ATTENDANCE MODEL - TRAINER CHECK-IN TRACKING
// ============================================

const mongoose = require('mongoose');


// ============================================
// TRAINER ATTENDANCE SCHEMA DEFINITION
// ============================================

/**
 * TrainerAttendance Schema
 * Tracks trainer check-ins/check-outs at the gym
 * Marked by admin at reception
 */
const trainerAttendanceSchema = new mongoose.Schema(
  {
    // Trainer Reference
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trainer',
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

    // Date (stored as string for easy querying)
    date: {
      type: String, // Format: YYYY-MM-DD
      required: [true, 'Date is required'],
      index: true
    },

    // Check-in Time
    checkInTime: {
      type: String, // Format: HH:MM:SS
      required: [true, 'Check-in time is required']
    },

    // Check-out Time (optional)
    checkOutTime: {
      type: String, // Format: HH:MM:SS
      default: null
    },

    // Admin who marked the attendance
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },

    // Notes (optional)
    notes: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true,
    collection: 'trainer_attendances'
  }
);


// ============================================
// INDEXES
// ============================================

// One attendance per trainer per day
trainerAttendanceSchema.index({ trainerId: 1, date: 1 }, { unique: true });

// Query by org and date
trainerAttendanceSchema.index({ orgId: 1, date: 1 });

// Query by org, trainer, and date range
trainerAttendanceSchema.index({ orgId: 1, trainerId: 1, date: 1 });


// ============================================
// VIRTUAL PROPERTIES
// ============================================

trainerAttendanceSchema.virtual('sessionDuration').get(function() {
  if (!this.checkOutTime) return null;
  const [inHour, inMin] = this.checkInTime.split(':').map(Number);
  const [outHour, outMin] = this.checkOutTime.split(':').map(Number);
  const inMinutes = inHour * 60 + inMin;
  const outMinutes = outHour * 60 + outMin;
  return outMinutes - inMinutes;
});

trainerAttendanceSchema.virtual('isCurrentlyInGym').get(function() {
  return this.checkOutTime === null;
});


// ============================================
// INSTANCE METHODS
// ============================================

trainerAttendanceSchema.methods.markCheckOut = async function(time) {
  this.checkOutTime = time;
  return this.save();
};


// ============================================
// STATIC METHODS
// ============================================

trainerAttendanceSchema.statics.findTodayByOrg = function(orgId) {
  const today = new Date().toISOString().split('T')[0];
  return this.find({ orgId, date: today })
    .populate({
      path: 'trainerId',
      populate: { path: 'userId', select: 'name email' }
    })
    .populate('markedBy', 'name')
    .sort({ checkInTime: 1 });
};

trainerAttendanceSchema.statics.findByTrainer = function(trainerId, limit = 30) {
  return this.find({ trainerId })
    .sort({ date: -1 })
    .limit(limit)
    .populate('markedBy', 'name');
};

trainerAttendanceSchema.statics.findCurrentlyInGym = function(orgId) {
  const today = new Date().toISOString().split('T')[0];
  return this.find({ orgId, date: today, checkOutTime: null })
    .populate({
      path: 'trainerId',
      populate: { path: 'userId', select: 'name email' }
    })
    .sort({ checkInTime: 1 });
};


// ============================================
// QUERY HELPERS
// ============================================

trainerAttendanceSchema.query.byOrg = function(orgId) {
  return this.where({ orgId });
};

trainerAttendanceSchema.query.byDate = function(date) {
  return this.where({ date });
};

trainerAttendanceSchema.query.byDateRange = function(startDate, endDate) {
  return this.where({ date: { $gte: startDate, $lte: endDate } });
};


// ============================================
// EXPORT MODEL
// ============================================

const TrainerAttendance = mongoose.model('TrainerAttendance', trainerAttendanceSchema);

module.exports = TrainerAttendance;
