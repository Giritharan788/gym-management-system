// ============================================
// OTP ROUTES
// ============================================

const express = require('express');
const router = express.Router();
const { sendOtp } = require('../controllers/otp.controller');

/**
 * @route   POST /api/otp/send
 * @desc    Send email OTP for gym registration
 * @access  Public
 * @body    { email }
 */
router.post('/send', sendOtp);

module.exports = router;
