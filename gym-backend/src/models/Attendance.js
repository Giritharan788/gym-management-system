// ============================================
// ATTENDANCE MODEL - GYM CHECK-IN TRACKING
// ============================================

// Import Mongoose
const mongoose = require('mongoose');


// ============================================
// ATTENDANCE SCHEMA DEFINITION
// ============================================

/**
 * Attendance Schema
 * Tracks member check-ins/check-outs at the gym
 * Marked by admin at reception
 */
const attendanceSchema = new mongoose.Schema(
  {
    // Member Reference
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Member ID is required'],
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
      type: String, // Format: YYYY-MM-DD (e.g., "2026-02-08")
      required: [true, 'Date is required'],
      index: true
    },

    // Check-in Time
    checkInTime: {
      type: String, // Format: HH:MM:SS (e.g., "08:30:00")
      required: [true, 'Check-in time is required']
    },

    // Check-out Time (optional)
    checkOutTime: {
      type: String, // Format: HH:MM:SS (e.g., "10:15:00")
      default: null
    },

    // Admin who marked the attendance
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },

    // Notes (optional - for special cases)
    notes: {
      type: String,
      default: ''
    }
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    collection: 'attendances'
  }
);


// ============================================
// INDEXES
// ============================================

/**
 * Compound unique index: One attendance per member per day
 * Prevents duplicate check-ins
 */
attendanceSchema.index({ memberId: 1, date: 1 }, { unique: true });

/**
 * Compound index: Query attendance by organization and date
 * Optimizes "who checked in today" queries
 */
attendanceSchema.index({ orgId: 1, date: 1 });

/**
 * Compound index: Query by organization, member, and date range
 * Optimizes member attendance history queries
 */
attendanceSchema.index({ orgId: 1, memberId: 1, date: 1 });


// ============================================
// VIRTUAL PROPERTIES
// ============================================

/**
 * Virtual: sessionDuration
 * Calculates time spent in gym (if checked out)
 * Returns duration in minutes
 */
attendanceSchema.virtual('sessionDuration').get(function() {
  if (!this.checkOutTime) return null;

  // Parse times
  const [inHour, inMin, inSec] = this.checkInTime.split(':').map(Number);
  const [outHour, outMin, outSec] = this.checkOutTime.split(':').map(Number);

  // Calculate minutes
  const inMinutes = inHour * 60 + inMin;
  const outMinutes = outHour * 60 + outMin;

  return outMinutes - inMinutes;
});

/**
 * Virtual: isCurrentlyInGym
 * Checks if member is still in gym (no check-out)
 */
attendanceSchema.virtual('isCurrentlyInGym').get(function() {
  return this.checkOutTime === null;
});


// ============================================
// INSTANCE METHODS
// ============================================

/**
 * Method: Mark check-out
 * @param {String} time - Check-out time in HH:MM:SS format
 */
attendanceSchema.methods.markCheckOut = async function(time) {
  this.checkOutTime = time;
  return this.save();
};


// ============================================
// STATIC METHODS
// ============================================

/**
 * Static: Find today's attendance for an organization
 * @param {String} orgId - Organization ID
 * @returns {Promise<Array>}
 */
attendanceSchema.statics.findTodayByOrg = function(orgId) {
  const today = new Date().toISOString().split('T')[0]; // "YYYY-MM-DD"
  
  return this.find({ 
    orgId, 
    date: today 
  })
    .populate('memberId', 'userId height initialWeight')
    .populate({
      path: 'memberId',
      populate: {
        path: 'userId',
        select: 'name email'
      }
    })
    .populate('markedBy', 'name')
    .sort({ checkInTime: 1 });
};

/**
 * Static: Find member's attendance history
 * @param {String} memberId - Member ID
 * @param {Number} limit - Number of records to return
 * @returns {Promise<Array>}
 */
attendanceSchema.statics.findByMember = function(memberId, limit = 30) {
  return this.find({ memberId })
    .sort({ date: -1 })
    .limit(limit)
    .populate('markedBy', 'name');
};

/**
 * Static: Count attendance for date range
 * @param {String} orgId - Organization ID
 * @param {String} startDate - Start date (YYYY-MM-DD)
 * @param {String} endDate - End date (YYYY-MM-DD)
 * @returns {Promise<Number>}
 */
attendanceSchema.statics.countInDateRange = function(orgId, startDate, endDate) {
  return this.countDocuments({
    orgId,
    date: { $gte: startDate, $lte: endDate }
  });
};

/**
 * Static: Find currently in gym (checked in but not checked out)
 * @param {String} orgId - Organization ID
 * @returns {Promise<Array>}
 */
attendanceSchema.statics.findCurrentlyInGym = function(orgId) {
  const today = new Date().toISOString().split('T')[0];
  
  return this.find({
    orgId,
    date: today,
    checkOutTime: null
  })
    .populate('memberId', 'userId')
    .populate({
      path: 'memberId',
      populate: {
        path: 'userId',
        select: 'name email'
      }
    })
    .sort({ checkInTime: 1 });
};

/**
 * Static: Get attendance statistics for a date range
 * @param {String} orgId - Organization ID
 * @param {String} startDate - Start date (YYYY-MM-DD)
 * @param {String} endDate - End date (YYYY-MM-DD)
 * @returns {Promise<Object>}
 */
attendanceSchema.statics.getStats = async function(orgId, startDate, endDate) {
  const attendances = await this.find({
    orgId,
    date: { $gte: startDate, $lte: endDate }
  });

  // Calculate statistics
  const totalAttendances = attendances.length;
  const uniqueMembers = new Set(attendances.map(a => a.memberId.toString())).size;
  
  // Average attendances per day
  const dateSet = new Set(attendances.map(a => a.date));
  const totalDays = dateSet.size;
  const avgPerDay = totalDays > 0 ? (totalAttendances / totalDays).toFixed(1) : 0;

  // Calculate average session duration (for completed sessions)
  const completedSessions = attendances.filter(a => a.checkOutTime);
  let avgDuration = 0;
  
  if (completedSessions.length > 0) {
    const totalMinutes = completedSessions.reduce((sum, attendance) => {
      const [inHour, inMin] = attendance.checkInTime.split(':').map(Number);
      const [outHour, outMin] = attendance.checkOutTime.split(':').map(Number);
      const duration = (outHour * 60 + outMin) - (inHour * 60 + inMin);
      return sum + duration;
    }, 0);
    avgDuration = Math.round(totalMinutes / completedSessions.length);
  }

  return {
    totalAttendances,
    uniqueMembers,
    avgAttendancesPerDay: parseFloat(avgPerDay),
    avgSessionDuration: avgDuration, // in minutes
    completedSessions: completedSessions.length,
    ongoingSessions: totalAttendances - completedSessions.length,
    dateRange: {
      start: startDate,
      end: endDate,
      days: totalDays
    }
  };
};


// ============================================
// QUERY HELPERS
// ============================================

/**
 * Query Helper: Filter by organization
 */
attendanceSchema.query.byOrg = function(orgId) {
  return this.where({ orgId });
};

/**
 * Query Helper: Filter by date
 */
attendanceSchema.query.byDate = function(date) {
  return this.where({ date });
};

/**
 * Query Helper: Filter by date range
 */
attendanceSchema.query.byDateRange = function(startDate, endDate) {
  return this.where({ date: { $gte: startDate, $lte: endDate } });
};

/**
 * Query Helper: Filter currently in gym
 */
attendanceSchema.query.currentlyInGym = function() {
  return this.where({ checkOutTime: null });
};


// ============================================
// EXPORT MODEL
// ============================================

const Attendance = mongoose.model('Attendance', attendanceSchema);

module.exports = Attendance;        