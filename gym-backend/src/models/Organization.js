// ============================================
// ORGANIZATION MODEL - TENANT/GYM LAYER
// ============================================

// Import Mongoose
const mongoose = require('mongoose');


// ============================================
// ORGANIZATION SCHEMA DEFINITION
// ============================================

/**
 * Organization Schema
 * Represents a gym/tenant in the multi-tenant system
 * Each organization has its own isolated set of users, members, trainers, etc.
 */
const organizationSchema = new mongoose.Schema(
  {
    // Basic Information
    gymName: {
      type: String,
      required: [true, 'Gym name is required'],
      trim: true,
      minlength: [2, 'Gym name must be at least 2 characters long'],
      maxlength: [100, 'Gym name cannot exceed 100 characters']
    },

    ownerName: {
      type: String,
      required: [true, 'Owner name is required'],
      trim: true
    },

    // Contact Information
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

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true
    },

    address: {
      street: {
        type: String,
        required: [true, 'Street address is required']
      },
      city: {
        type: String,
        required: [true, 'City is required']
      },
      state: {
        type: String,
        required: [true, 'State is required']
      },
      zipCode: {
        type: String,
        required: [true, 'ZIP code is required']
      },
      country: {
        type: String,
        required: [true, 'Country is required'],
        default: 'USA'
      }
    },

    // Configuration Settings
    settings: {
      // Business Hours
      businessHours: {
        monday: { 
          open: { type: String, default: '06:00' },
          close: { type: String, default: '22:00' }
        },
        tuesday: { 
          open: { type: String, default: '06:00' },
          close: { type: String, default: '22:00' }
        },
        wednesday: { 
          open: { type: String, default: '06:00' },
          close: { type: String, default: '22:00' }
        },
        thursday: { 
          open: { type: String, default: '06:00' },
          close: { type: String, default: '22:00' }
        },
        friday: { 
          open: { type: String, default: '06:00' },
          close: { type: String, default: '22:00' }
        },
        saturday: { 
          open: { type: String, default: '08:00' },
          close: { type: String, default: '20:00' }
        },
        sunday: { 
          open: { type: String, default: '08:00' },
          close: { type: String, default: '20:00' }
        }
      }
    },

    // Soft Delete Flag
    isActive: {
      type: Boolean,
      default: true,
      index: true
    },

    // Metadata (statistics)
    totalMembers: {
      type: Number,
      default: 0
    },

    totalTrainers: {
      type: Number,
      default: 0
    }
  },
  {
    // Schema Options
    timestamps: true,  // Adds createdAt and updatedAt
    collection: 'organizations'
  }
);


// ============================================
// INDEXES
// ============================================

/**
 * Unique index on email
 * Each gym must have a unique contact email
 */
organizationSchema.index({ email: 1 }, { unique: true });


// ============================================
// VIRTUAL PROPERTIES
// ============================================

/**
 * Virtual: fullAddress
 * Concatenates address fields into a single string
 */
organizationSchema.virtual('fullAddress').get(function() {
  return `${this.address.street}, ${this.address.city}, ${this.address.state} ${this.address.zipCode}, ${this.address.country}`;
});


// ============================================
// INSTANCE METHODS
// ============================================

/**
 * Method: Update member count
 * @param {Number} increment - Number to add (can be negative)
 */
organizationSchema.methods.updateMemberCount = async function(increment) {
  this.totalMembers += increment;
  return this.save();
};

/**
 * Method: Update trainer count
 * @param {Number} increment - Number to add (can be negative)
 */
organizationSchema.methods.updateTrainerCount = async function(increment) {
  this.totalTrainers += increment;
  return this.save();
};


// ============================================
// STATIC METHODS
// ============================================

/**
 * Static: Find all active organizations
 * @returns {Promise<Array>}
 */
organizationSchema.statics.findActive = function() {
  return this.find({ isActive: true });
};


// ============================================
// QUERY HELPERS
// ============================================

/**
 * Query Helper: Filter by active status
 */
organizationSchema.query.active = function() {
  return this.where({ isActive: true });
};


// ============================================
// EXPORT MODEL
// ============================================

/**
 * Create and export the Organization model
 */
const Organization = mongoose.model('Organization', organizationSchema);

module.exports = Organization;