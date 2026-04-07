// ============================================
// PROGRESS LOG MODEL - MEMBER PROGRESS TRACKING
// ============================================

// Import Mongoose
const mongoose = require('mongoose');


// ============================================
// PROGRESS LOG SCHEMA DEFINITION
// ============================================

/**
 * Progress Log Schema
 * Tracks member progress over time (weight, measurements, notes)
 */
const progressLogSchema = new mongoose.Schema(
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

    // Trainer who recorded this (optional - member can also log)
    trainerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },

    // Date of measurement
    date: {
      type: Date,
      required: [true, 'Date is required'],
      default: Date.now,
      index: true
    },

    // Weight
    weight: {
      type: Number, // in kg
      required: [true, 'Weight is required'],
      min: [20, 'Weight must be at least 20 kg'],
      max: [500, 'Weight cannot exceed 500 kg']
    },

    // Body Measurements (all in cm)
    measurements: {
      chest: {
        type: Number,
        min: [0, 'Chest measurement cannot be negative'],
        max: [300, 'Chest measurement cannot exceed 300 cm'],
        default: null
      },
      waist: {
        type: Number,
        min: [0, 'Waist measurement cannot be negative'],
        max: [300, 'Waist measurement cannot exceed 300 cm'],
        default: null
      },
      hips: {
        type: Number,
        min: [0, 'Hips measurement cannot be negative'],
        max: [300, 'Hips measurement cannot exceed 300 cm'],
        default: null
      },
      biceps: {
        type: Number,
        min: [0, 'Biceps measurement cannot be negative'],
        max: [100, 'Biceps measurement cannot exceed 100 cm'],
        default: null
      },
      thighs: {
        type: Number,
        min: [0, 'Thighs measurement cannot be negative'],
        max: [150, 'Thighs measurement cannot exceed 150 cm'],
        default: null
      },
      calves: {
        type: Number,
        min: [0, 'Calves measurement cannot be negative'],
        max: [100, 'Calves measurement cannot exceed 100 cm'],
        default: null
      }
    },

    // Notes
    trainerNotes: {
      type: String,
      maxlength: [1000, 'Trainer notes cannot exceed 1000 characters'],
      default: ''
    },

    memberNotes: {
      type: String,
      maxlength: [1000, 'Member notes cannot exceed 1000 characters'],
      default: ''
    },

    // Demo protection
    isSeeded: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
    collection: 'progresslogs'
  }
);


// ============================================
// INDEXES
// ============================================

/**
 * Compound index: orgId + memberId + date
 * Optimizes queries for member progress history
 */
progressLogSchema.index({ orgId: 1, memberId: 1, date: -1 });

/**
 * Compound index: orgId + trainerId + date
 * Optimizes queries for trainer's recorded logs
 */
progressLogSchema.index({ orgId: 1, trainerId: 1, date: -1 });


// ============================================
// VIRTUAL PROPERTIES
// ============================================

/**
 * Virtual: hasMeasurements
 * Checks if any body measurements were recorded
 */
progressLogSchema.virtual('hasMeasurements').get(function() {
  return this.measurements.chest !== null ||
         this.measurements.waist !== null ||
         this.measurements.hips !== null ||
         this.measurements.biceps !== null ||
         this.measurements.thighs !== null ||
         this.measurements.calves !== null;
});


// ============================================
// INSTANCE METHODS
// ============================================

/**
 * Method: Get weight difference from previous log
 * @param {Object} previousLog - Previous progress log
 * @returns {Number} - Weight difference (positive = gained, negative = lost)
 */
progressLogSchema.methods.getWeightDifference = function(previousLog) {
  if (!previousLog || !previousLog.weight) return null;
  return parseFloat((this.weight - previousLog.weight).toFixed(2));
};

/**
 * Method: Get measurement differences from previous log
 * @param {Object} previousLog - Previous progress log
 * @returns {Object} - Measurement differences
 */
progressLogSchema.methods.getMeasurementDifferences = function(previousLog) {
  if (!previousLog) return null;

  const differences = {};
  const fields = ['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves'];

  fields.forEach(field => {
    if (this.measurements[field] !== null && previousLog.measurements[field] !== null) {
      differences[field] = parseFloat(
        (this.measurements[field] - previousLog.measurements[field]).toFixed(2)
      );
    }
  });

  return Object.keys(differences).length > 0 ? differences : null;
};


// ============================================
// STATIC METHODS
// ============================================

/**
 * Static: Find progress logs for a member
 * @param {String} memberId - Member ID
 * @param {Number} limit - Number of records to return
 * @returns {Promise<Array>}
 */
progressLogSchema.statics.findByMember = function(memberId, limit = 30) {
  return this.find({ memberId })
    .sort({ date: -1 })
    .limit(limit)
    .populate('trainerId', 'name')
    .populate('memberId', 'userId')
    .populate({
      path: 'memberId',
      populate: {
        path: 'userId',
        select: 'name email'
      }
    });
};

/**
 * Static: Find logs recorded by a trainer
 * @param {String} trainerId - Trainer's User ID
 * @param {Number} limit - Number of records to return
 * @returns {Promise<Array>}
 */
progressLogSchema.statics.findByTrainer = function(trainerId, limit = 50) {
  return this.find({ trainerId })
    .sort({ date: -1 })
    .limit(limit)
    .populate('trainerId', 'name')
    .populate('memberId', 'userId')
    .populate({
      path: 'memberId',
      populate: {
        path: 'userId',
        select: 'name email'
      }
    });
};

/**
 * Static: Get latest log for a member
 * @param {String} memberId - Member ID
 * @returns {Promise<Object>}
 */
progressLogSchema.statics.getLatest = function(memberId) {
  return this.findOne({ memberId })
    .sort({ date: -1 })
    .populate('trainerId', 'name');
};

/**
 * Static: Get progress analytics for a member
 * @param {String} memberId - Member ID
 * @param {String} startDate - Start date (optional)
 * @param {String} endDate - End date (optional)
 * @returns {Promise<Object>}
 */
progressLogSchema.statics.getAnalytics = async function(memberId, startDate, endDate) {
  // Build query
  const query = { memberId };
  if (startDate || endDate) {
    query.date = {};
    if (startDate) query.date.$gte = new Date(startDate);
    if (endDate) query.date.$lte = new Date(endDate);
  }

  // Get all logs for the period
  const logs = await this.find(query).sort({ date: 1 });

  if (logs.length === 0) {
    return {
      totalLogs: 0,
      dateRange: { start: null, end: null },
      weight: null,
      measurements: null
    };
  }

  // First and last logs
  const firstLog = logs[0];
  const lastLog = logs[logs.length - 1];

  // Weight analytics
  const weightChange = lastLog.weight - firstLog.weight;
  const weightLogs = logs.map(l => l.weight);
  const avgWeight = weightLogs.reduce((sum, w) => sum + w, 0) / weightLogs.length;
  const minWeight = Math.min(...weightLogs);
  const maxWeight = Math.max(...weightLogs);

  // Measurement analytics
  const measurementFields = ['chest', 'waist', 'hips', 'biceps', 'thighs', 'calves'];
  const measurementAnalytics = {};

  measurementFields.forEach(field => {
    const values = logs
      .map(l => l.measurements[field])
      .filter(v => v !== null);

    if (values.length > 0) {
      measurementAnalytics[field] = {
        initial: firstLog.measurements[field],
        current: lastLog.measurements[field],
        change: lastLog.measurements[field] - firstLog.measurements[field],
        min: Math.min(...values),
        max: Math.max(...values)
      };
    }
  });

  return {
    totalLogs: logs.length,
    dateRange: {
      start: firstLog.date,
      end: lastLog.date,
      days: Math.ceil((lastLog.date - firstLog.date) / (1000 * 60 * 60 * 24))
    },
    weight: {
      initial: firstLog.weight,
      current: lastLog.weight,
      change: parseFloat(weightChange.toFixed(2)),
      average: parseFloat(avgWeight.toFixed(2)),
      min: minWeight,
      max: maxWeight,
      trend: weightChange > 0 ? 'gaining' : weightChange < 0 ? 'losing' : 'stable'
    },
    measurements: Object.keys(measurementAnalytics).length > 0 ? measurementAnalytics : null,
    logs: logs.map(log => ({
      date: log.date,
      weight: log.weight,
      measurements: log.measurements
    }))
  };
};


// ============================================
// QUERY HELPERS
// ============================================

/**
 * Query Helper: Filter by organization
 */
progressLogSchema.query.byOrg = function(orgId) {
  return this.where({ orgId });
};

/**
 * Query Helper: Filter by date range
 */
progressLogSchema.query.byDateRange = function(startDate, endDate) {
  const query = {};
  if (startDate) query.$gte = new Date(startDate);
  if (endDate) query.$lte = new Date(endDate);
  return this.where({ date: query });
};


// ============================================
// EXPORT MODEL
// ============================================

const ProgressLog = mongoose.model('ProgressLog', progressLogSchema);

module.exports = ProgressLog;