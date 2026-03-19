// ============================================
// IMPORTS (External Libraries & Modules)
// ============================================

// Load environment variables from .env file
require('dotenv').config();

// Express: Web framework for handling HTTP requests
const express = require('express');

// CORS: Allows frontend (different origin) to call this API
const cors = require('cors');

// Helmet: Adds security headers to HTTP responses
const helmet = require('helmet');

// Cookie Parser: Reads cookies from incoming requests
const cookieParser = require('cookie-parser');

// Rate Limit: Prevents abuse by limiting request frequency
const rateLimit = require('express-rate-limit');

// Database connection function
const connectDatabase = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth.routes');
const memberRoutes = require('./routes/member.routes');
const trainerRoutes = require('./routes/trainer.routes');
const attendanceRoutes = require('./routes/attendance.routes'); 
const progressRoutes = require('./routes/progress.routes');
const workoutRoutes = require('./routes/workout.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const errorHandler = require('./middleware/errorHandler')


// ============================================
// INITIALIZE EXPRESS APP
// ============================================

const app = express();


// ============================================
// CONFIGURATION VARIABLES
// ============================================

// Get port from environment variables (default: 5000)
const PORT = process.env.PORT || 5000;


// ============================================
// DATABASE CONNECTION
// ============================================

// Connect to MongoDB database
connectDatabase();


// ============================================
// MIDDLEWARE SETUP
// ============================================

// 1. Security: Add security-related HTTP headers
app.use(helmet());

// 2. CORS: Allow cross-origin requests (frontend can call backend)
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'], // React app URL (will be different in production)
  credentials: true // Allow cookies to be sent with requests
}));

// 3. Body Parsing: Parse incoming JSON request bodies
app.use(express.json());

// 4. Body Parsing: Parse URL-encoded form data
app.use(express.urlencoded({ extended: true }));

// 5. Cookie Parsing: Read cookies from requests
app.use(cookieParser());

// 6. Rate Limiting: Prevent brute-force attacks
// Strict — login/register only (prevent brute force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20, // only 20 login attempts per 15 min
  message: 'Too many login attempts, please try again later'
})

// Normal API calls — generous for logged in users
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500
})

// Relaxed — read-heavy pages like dashboard, analytics
const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000
})


// ============================================
// ROUTES (API Endpoints)
// ============================================

// Health check route (test if server is running)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Register auth routes
app.use('/api/auth',         authLimiter,  authRoutes)
app.use('/api/analytics',    readLimiter,  analyticsRoutes)
app.use('/api/members',      apiLimiter,   memberRoutes)
app.use('/api/trainers',     apiLimiter,   trainerRoutes)
app.use('/api/attendance',   apiLimiter,   attendanceRoutes)
app.use('/api/progress',     apiLimiter,   progressRoutes)
app.use('/api/workout-plans',apiLimiter,   workoutRoutes)


// ============================================
// ERROR HANDLING
// ============================================

// 404 Handler: Catch all undefined routes
app.use((req, res, next) => {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.originalUrl} not found`
  });
});

// Global Error Handler: Catch all errors
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Internal Server Error'
  });
});

app.use(errorHandler);

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log('🚀 Server started successfully');
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📡 Server running on: http://localhost:${PORT}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
});