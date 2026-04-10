require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const connectDatabase = require('./config/database');
const authRoutes = require('./routes/auth.routes');
const memberRoutes = require('./routes/member.routes');
const trainerRoutes = require('./routes/trainer.routes');
const attendanceRoutes = require('./routes/attendance.routes');
const progressRoutes = require('./routes/progress.routes');
const workoutRoutes = require('./routes/workout.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const dietplanRoutes = require('./routes/dietplan.routes');
const announcementRoutes = require('./routes/announcement.routes');
const organizationRoutes = require('./routes/organization.routes');
const otpRoutes = require('./routes/otp.routes');
const platformRoutes = require('./routes/platform.routes');

const errorHandler = require('./middleware/errorHandler')
const demoProtection = require('./middleware/demoProtection')
const { startDemoCleanup } = require('./utils/demoCleanup');

const app = express();
const PORT = process.env.PORT || 5000;
// MONGO_URI validated inside connectDatabase() — never log credentials

connectDatabase();

app.use(helmet());
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'https://main.d3eat9hzbenu5g.amplifyapp.com',
  'https://gym-management-system-gules-eight.vercel.app'
];
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, Postman, server-to-server)
    if (!origin) return callback(null, true);
    // Allow any Vercel preview URL from this project
    if (origin.endsWith('.vercel.app') || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(cookieParser());

// Only login and register are rate limited
// Refresh, logout, me are NOT limited — they are not attack vectors
// In development max is 1000 so you never get blocked while testing
// In production max is 20 to prevent brute force attacks
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 20 : 1000,
  handler: (req, res) => {
    res.status(429).json({
      status: 'error',
      message: 'Too many login attempts, please try again later'
    })
  }
})

// Generous limit for all other API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 500 : 5000,
  handler: (req, res) => {
    res.status(429).json({
      status: 'error',
      message: 'Too many requests, please try again later'
    })
  }
})

// More generous for analytics — read heavy pages
const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 1000 : 5000,
  handler: (req, res) => {
    res.status(429).json({
      status: 'error',
      message: 'Too many requests, please try again later'
    })
  }
})

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth/login', loginLimiter, authRoutes)
app.use('/api/auth/register', loginLimiter, authRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/analytics', readLimiter, analyticsRoutes)
app.use('/api/members', apiLimiter, memberRoutes)
app.use('/api/trainers', apiLimiter, trainerRoutes)
app.use('/api/attendance', apiLimiter, attendanceRoutes)
app.use('/api/progress', apiLimiter, progressRoutes)
app.use('/api/workout-plans', apiLimiter, workoutRoutes)
app.use('/api/diet-plans', apiLimiter, dietplanRoutes)
app.use('/api/announcements', apiLimiter, announcementRoutes)
app.use('/api/organizations', apiLimiter, organizationRoutes)
app.use('/api/otp', apiLimiter, otpRoutes)
app.use('/api/platform', apiLimiter, platformRoutes)


app.use((req, res, next) => {
  res.status(404).json({
    status: 'error',
    message: `Route ${req.originalUrl} not found`
  });
});

app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  const statusCode = err.status || 500;
  res.status(statusCode).json({
    status: 'error',
    message: statusCode === 500 ? 'Internal Server Error' : err.message
  });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log('🚀 Server started successfully');
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📡 Server running on: http://localhost:${PORT}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);

  // Start the automatic demo data cleanup (runs every hour)
  startDemoCleanup();
});