// ============================================
// DATABASE CONNECTION MODULE
// ============================================

// Import Mongoose (ODM for MongoDB)
const mongoose = require('mongoose');


// ============================================
// CONNECTION FUNCTION
// ============================================

/**
 * Connects to MongoDB database
 * @returns {Promise<void>}
 */
const connectDatabase = async () => {
  try {
    // Get MongoDB connection string from environment variables
    const MONGO_URI = process.env.MONGO_URI;

    // Validate that MONGO_URI exists
    if (!MONGO_URI) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    // Connection options (Mongoose 6+ doesn't need most legacy options)
    const options = {
      // Automatically create indexes defined in schemas
      autoIndex: true,
    };

    // Connect to MongoDB
    await mongoose.connect(MONGO_URI, options);

    // Log success message
    console.log('✅ MongoDB connected successfully');
    console.log(`📊 Database: ${mongoose.connection.name}`);
    console.log(`🔗 Host: ${mongoose.connection.host}`);

  } catch (error) {
    // Log detailed error message
    console.error('❌ MongoDB connection failed:');
    console.error(`   Error: ${error.message}`);
    
    // Exit the process with failure code
    // In production, you might want to retry instead of exiting
    process.exit(1);
  }
};


// ============================================
// CONNECTION EVENT LISTENERS
// ============================================

// Listen for successful connection
mongoose.connection.on('connected', () => {
  console.log('🔌 Mongoose connected to MongoDB');
});

// Listen for disconnection
mongoose.connection.on('disconnected', () => {
  console.log('🔌 Mongoose disconnected from MongoDB');
});

// Listen for errors after initial connection
mongoose.connection.on('error', (err) => {
  console.error('🔌 Mongoose connection error:', err.message);
});

// Handle application termination
process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('🔌 Mongoose connection closed due to app termination');
  process.exit(0);
});


// ============================================
// EXPORT
// ============================================

// Export the connection function so other files can use it
module.exports = connectDatabase;