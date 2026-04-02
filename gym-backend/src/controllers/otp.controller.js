// ============================================
// OTP CONTROLLER
// ============================================

const Otp = require('../models/Otp');
const { sendOtpEmail, isSmtpConfigured } = require('../utils/emailService');

function generateSixDigitOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * @route POST /api/otp/send
 * @access Public
 */
const sendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Email is required'
      });
    }

    if (!isSmtpConfigured()) {
      return res.status(503).json({
        status: 'error',
        message:
          'Email is not configured on the server. Set EMAIL_USER and EMAIL_PASS in gym-backend/.env (use an app password for Gmail), then restart the backend.'
      });
    }

    const normalized = email.toLowerCase().trim();

    await Otp.deleteMany({ email: normalized });

    const otp = generateSixDigitOtp();
    await Otp.create({ email: normalized, otp });

    await sendOtpEmail(normalized, otp);

    res.status(200).json({
      status: 'success',
      message: 'Verification code sent to your email'
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    if (error.code === 'SMTP_NOT_CONFIGURED') {
      return res.status(503).json({
        status: 'error',
        message: error.message
      });
    }
    if (error.code === 'EAUTH') {
      return res.status(502).json({
        status: 'error',
        message:
          'Gmail rejected the login. Use a Google App Password (not your normal password), ensure EMAIL_USER matches that Google account, remove spaces from EMAIL_PASS or let the server normalize it, then restart. If it still fails, revoke the app password and create a new one.'
      });
    }
    res.status(500).json({
      status: 'error',
      message: 'Failed to send verification code',
      error: error.message
    });
  }
};

module.exports = { sendOtp };
