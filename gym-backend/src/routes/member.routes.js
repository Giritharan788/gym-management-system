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
  getExpiringMemberships,
  getMyProfile,
  updateMyProfile
} = require('../controllers/member.controller');

// Import middleware
const { authenticate, authorize } = require('../middleware/auth');
const { seedProtection } = require('../middleware/seedProtection');
const Member = require('../models/Member');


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
 * @route   GET /api/members/me
 * @desc    Get logged-in member's own profile + stats
 * @access  Private (Member role)
 * NOTE: Must come BEFORE /:id route so Express doesn't match "me" as an ID
 */
router.get(
  '/me',
  authenticate,
  authorize(['member']),
  getMyProfile
);


/**
 * @route   PATCH /api/members/me
 * @desc    Update logged-in member's own profile
 * @access  Private (Member role)
 */
router.patch(
  '/me',
  authenticate,
  seedProtection(Member),
  authorize(['member']),
  updateMyProfile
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
  seedProtection(Member),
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
  seedProtection(Member),
  authorize(['admin']),
  deleteMember
);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;