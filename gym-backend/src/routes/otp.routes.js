// ============================================
// OTP ROUTES
// ============================================

const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { sendOtp } = require('../controllers/otp.controller');

// Prevent email bombing by limiting OTP requests
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3, // Limit each IP to 3 OTP requests per windowMs
  message: {
    status: 'error',
    message: 'Too many OTP requests from this IP, please try again after 15 minutes'
  },
  standardHeaders: true, 
  legacyHeaders: false,
});

/**
 * @route   POST /api/otp/send
 * @desc    Send email OTP for gym registration
 * @access  Public
 * @body    { email }
 */
router.post('/send', otpLimiter, sendOtp);

module.exports = router;
