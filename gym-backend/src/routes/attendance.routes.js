// ============================================
// ATTENDANCE ROUTES - CHECK-IN/OUT ENDPOINTS
// ============================================

// Import Express Router
const express = require('express');
const router = express.Router();

// Import controller functions
const {
  checkInMember,
  checkOutMember,
  getTodayAttendance,
  getCurrentlyInGym,
  getAllAttendance,
  getMemberAttendance,
  getMyAttendance,
  getAttendanceStats,
  searchMemberForCheckIn,
  kioskCheckInOut,
  trainerKioskCheckInOut,
  checkInTrainer,
  checkOutTrainer,
  getTodayTrainerAttendance,
  getCurrentTrainersInGym,
  getAllTrainerAttendance,
  searchTrainerForCheckIn
} = require('../controllers/attendance.controller');

// Import middleware
const { authenticate, authorize } = require('../middleware/auth');


// ============================================
// ROUTES
// ============================================


router.post(
  '/kiosk',
  authenticate,
  authorize(['admin']),
  kioskCheckInOut
);

router.post(
  '/trainer/kiosk',
  authenticate,
  authorize(['admin']),
  trainerKioskCheckInOut
);


// ============================================
// TRAINER ATTENDANCE ROUTES (Admin only)
// ============================================

router.get(
  '/trainer/search',
  authenticate,
  authorize(['admin']),
  searchTrainerForCheckIn
);

router.post(
  '/trainer/check-in',
  authenticate,
  authorize(['admin']),
  checkInTrainer
);

router.patch(
  '/trainer/:id/check-out',
  authenticate,
  authorize(['admin']),
  checkOutTrainer
);

router.get(
  '/trainer/today',
  authenticate,
  authorize(['admin']),
  getTodayTrainerAttendance
);

router.get(
  '/trainer/current',
  authenticate,
  authorize(['admin']),
  getCurrentTrainersInGym
);

router.get(
  '/trainer',
  authenticate,
  authorize(['admin']),
  getAllTrainerAttendance
);

/**
 * @route   POST /api/attendance/check-in
 * @desc    Check in a member (admin/trainer marks attendance at reception)
 * @access  Private (Admin and Trainer only)
 * @body    { memberId }
 */
router.post(
  '/check-in',
  authenticate,
  authorize(['admin', 'trainer']),
  checkInMember
);


/**
 * @route   PATCH /api/attendance/:id/check-out
 * @desc    Check out a member
 * @access  Private (Admin only)
 */
router.patch(
  '/:id/check-out',
  authenticate,
  authorize(['admin']),
  checkOutMember
);


/**
 * @route   GET /api/attendance/search-member
 * @desc    Search for a member to check in (by name, email, or ID)
 * @access  Private (Admin and Trainer)
 * @query   query - Search term
 * NOTE: This must come before /today route to avoid matching "search-member" as :id
 */
router.get(
  '/search-member',
  authenticate,
  authorize(['admin', 'trainer']),
  searchMemberForCheckIn
);


/**
 * @route   GET /api/attendance/today
 * @desc    Get all check-ins for today
 * @access  Private (Admin and Trainer)
 */
router.get(
  '/today',
  authenticate,
  authorize(['admin', 'trainer']),
  getTodayAttendance
);


/**
 * @route   GET /api/attendance/current
 * @desc    Get members currently in the gym (not checked out yet)
 * @access  Private (Admin only)
 */
router.get(
  '/current',
  authenticate,
  authorize(['admin']),
  getCurrentlyInGym
);


/**
 * @route   GET /api/attendance/stats
 * @desc    Get attendance statistics for a date range
 * @access  Private (Admin only)
 * @query   startDate, endDate (optional - defaults to current month)
 */
router.get(
  '/stats',
  authenticate,
  authorize(['admin']),
  getAttendanceStats
);


/**
 * @route   GET /api/attendance/my-history
 * @desc    Get logged-in member's own attendance history
 * @access  Private (Member role)
 */
router.get(
  '/my-history',
  authenticate,
  authorize(['member']),
  getMyAttendance
);


/**
 * @route   GET /api/attendance/member/:memberId
 * @desc    Get attendance history for a specific member
 * @access  Private (Admin, Trainer, or Member themselves)
 */
router.get(
  '/member/:memberId',
  authenticate,
  authorize(['admin', 'trainer', 'member']),
  getMemberAttendance
);


/**
 * @route   GET /api/attendance
 * @desc    Get all attendance records with optional filters
 * @access  Private (Admin and Trainer)
 * @query   memberId, startDate, endDate, page, limit
 */
router.get(
  '/',
  authenticate,
  authorize(['admin', 'trainer']),
  getAllAttendance
);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;