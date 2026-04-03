// ============================================
// PLATFORM ROUTES - SUPER ADMIN ENDPOINTS
// ============================================
// Completely isolated from normal /api/auth and /api/* routes.
// Uses its own controller and authorization logic.
// ============================================

const express = require('express');
const router = express.Router();

const {
  platformLogin,
  platformRefresh,
  platformLogout,
  platformMe,
  getAllOrganizations,
  toggleOrganizationStatus
} = require('../controllers/platform.controller');

const { authenticate, authorize } = require('../middleware/auth');


// ============================================
// PUBLIC ROUTES (No authentication)
// ============================================

/**
 * @route   POST /api/platform/login
 * @desc    Super Admin login (isolated auth flow)
 * @access  Public
 */
router.post('/login', platformLogin);

/**
 * @route   POST /api/platform/refresh
 * @desc    Refresh Super Admin access token
 * @access  Public (requires refresh token cookie)
 */
router.post('/refresh', platformRefresh);


// ============================================
// PROTECTED ROUTES (superadmin only)
// ============================================

/**
 * @route   POST /api/platform/logout
 * @desc    Super Admin logout
 * @access  Private (superadmin)
 */
router.post('/logout', authenticate, authorize(['superadmin']), platformLogout);

/**
 * @route   GET /api/platform/me
 * @desc    Get current Super Admin profile
 * @access  Private (superadmin)
 */
router.get('/me', authenticate, authorize(['superadmin']), platformMe);

/**
 * @route   GET /api/platform/organizations
 * @desc    Get all organizations with owner and counts
 * @access  Private (superadmin)
 */
router.get('/organizations', authenticate, authorize(['superadmin']), getAllOrganizations);

/**
 * @route   PATCH /api/platform/organizations/:id/toggle-status
 * @desc    Toggle suspend/activate an organization
 * @access  Private (superadmin)
 */
router.patch('/organizations/:id/toggle-status', authenticate, authorize(['superadmin']), toggleOrganizationStatus);


// ============================================
// EXPORT
// ============================================

module.exports = router;
