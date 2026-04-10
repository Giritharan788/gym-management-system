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

    // Human-readable slug for login & URLs
    // Auto-generated from gymName but editable by admin
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [3, 'Slug must be at least 3 characters long'],
      maxlength: [60, 'Slug cannot exceed 60 characters'],
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        'Slug can only contain lowercase letters, numbers, and hyphens (no leading/trailing hyphens)'
      ]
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
        default: 'India'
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

    // Demo data protection flag
    isDemo: {
      type: Boolean,
      default: false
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

// Note: slug and email already have unique indexes via schema definition


// ============================================
// SLUG GENERATION HELPER
// ============================================

/**
 * Converts a string to a URL-safe slug
 * e.g. "Iron Fitness Gym" → "iron-fitness-gym"
 * @param {String} str - Input string
 * @returns {String} - URL-safe slug
 */
function generateSlug(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')   // Remove special characters
    .replace(/\s+/g, '-')            // Replace spaces with hyphens
    .replace(/-+/g, '-')             // Collapse multiple hyphens
    .replace(/^-|-$/g, '');           // Remove leading/trailing hyphens
}


// ============================================
// MIDDLEWARE (Hooks)
// ============================================

/**
 * Pre-validate Hook: Auto-generate slug from gymName if not provided
 */
organizationSchema.pre('validate', function(next) {
  if (!this.slug && this.gymName) {
    this.slug = generateSlug(this.gymName);
  }
  next();
});

/**
 * Pre-deleteOne Hook: CASCADE DELETE
 * When an Organization is deleted, remove ALL child documents
 * This prevents orphaned data across tenants
 */
organizationSchema.pre('deleteOne', { document: true, query: false }, async function(next) {
  const orgId = this._id;
  
  // Lazy-require to avoid circular dependency issues
  const User         = require('./User');
  const Member       = require('./Member');
  const Trainer      = require('./Trainer');
  const Attendance   = require('./Attendance');
  const TrainerAttendance = require('./TrainerAttendance');
  const DietPlan     = require('./DietPlan');
  const WorkoutPlan  = require('./WorkoutPlan');
  const ProgressLog  = require('./ProgressLog');
  const Announcement = require('./Announcement');

  console.log(`🗑️  Cascading delete for Organization ${orgId}...`);
  
  await Promise.all([
    User.deleteMany({ orgId }),
    Member.deleteMany({ orgId }),
    Trainer.deleteMany({ orgId }),
    Attendance.deleteMany({ orgId }),
    TrainerAttendance.deleteMany({ orgId }),
    DietPlan.deleteMany({ orgId }),
    WorkoutPlan.deleteMany({ orgId }),
    ProgressLog.deleteMany({ orgId }),
    Announcement.deleteMany({ orgId }),
  ]);

  console.log(`✅ All child documents for Organization ${orgId} deleted.`);
  next();
});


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

/**
 * Static: Find organization by slug
 * @param {String} slug - Organization slug
 * @returns {Promise<Object>}
 */
organizationSchema.statics.findBySlug = function(slug) {
  return this.findOne({ slug: slug.toLowerCase(), isActive: true });
};

/**
 * Static: Generate a unique slug from a name
 * Appends a numeric suffix if the base slug is already taken
 * @param {String} name - The gym name to slugify
 * @returns {Promise<String>} - A unique slug
 */
organizationSchema.statics.generateUniqueSlug = async function(name) {
  const baseSlug = generateSlug(name);
  let slug = baseSlug;
  let counter = 1;

  while (await this.findOne({ slug })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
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