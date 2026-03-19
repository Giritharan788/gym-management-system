// ============================================
// MEMBER ROUTES - MEMBER MANAGEMENT ENDPOINTS
// ============================================

// Import Express Router
const express = require('express');
const router = express.Router();

// Import controller functions
const {
  createMember,
  getAllMembers,
  getMemberById,
  updateMember,
  deleteMember,
  getExpiringMemberships
} = require('../controllers/member.controller');

// Import middleware
const { authenticate, authorize } = require('../middleware/auth');


// ============================================
// ROUTES
// ============================================

/**
 * @route   POST /api/members
 * @desc    Create a new member
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  authorize(['admin']),
  createMember
);


/**
 * @route   GET /api/members
 * @desc    Get all members in organization
 * @access  Private (Admin and Trainer)
 */
router.get(
  '/',
  authenticate,
  authorize(['admin', 'trainer']),
  getAllMembers
);


/**
 * @route   GET /api/members/expiring
 * @desc    Get members with expiring memberships
 * @access  Private (Admin only)
 * NOTE: This route must come BEFORE /:id route
 *       Otherwise Express thinks "expiring" is an :id value
 */
router.get(
  '/expiring',
  authenticate,
  authorize(['admin']),
  getExpiringMemberships
);


/**
 * @route   GET /api/members/:id
 * @desc    Get a single member by ID
 * @access  Private (Admin, Trainer, Member themselves)
 */
router.get(
  '/:id',
  authenticate,
  authorize(['admin', 'trainer', 'member']),
  getMemberById
);


/**
 * @route   PATCH /api/members/:id
 * @desc    Update member information
 * @access  Private (Admin only)
 */
router.patch(
  '/:id',
  authenticate,
  authorize(['admin']),
  updateMember
);


/**
 * @route   DELETE /api/members/:id
 * @desc    Soft delete a member
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  authorize(['admin']),
  deleteMember
);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;