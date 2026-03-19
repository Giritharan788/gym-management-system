// ============================================
// AUTH ROUTES - AUTHENTICATION ENDPOINTS
// ============================================

// Import Express Router
const express = require('express');
const router = express.Router();

// Import auth controller functions
const {
  register,
  login,
  refreshAccessToken,
  logout,
  getCurrentUser
} = require('../controllers/auth.controller');

// Import auth middleware
const { authenticate } = require('../middleware/auth');


// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 * @body    { name, email, password, role, orgId }
 */
router.post('/register', register);

/**
 * @route   POST /api/auth/login
 * @desc    Login user and get tokens
 * @access  Public
 * @body    { email, password, orgId }
 */
router.post('/login', login);

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token using refresh token
 * @access  Public (requires refresh token in cookies)
 */
router.post('/refresh', refreshAccessToken);


// ============================================
// PROTECTED ROUTES (Authentication required)
// ============================================

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (clear refresh token)
 * @access  Private
 */
router.post('/logout', authenticate, logout);

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged-in user's information
 * @access  Private
 */
router.get('/me', authenticate, getCurrentUser);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;