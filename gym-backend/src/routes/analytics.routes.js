// ============================================
// ANALYTICS ROUTES - DASHBOARD ENDPOINTS
// ============================================

// Import Express Router
const express = require('express');
const router = express.Router();

// Import controller functions
const {
  getDashboardOverview,
  getAttendanceAnalytics,
  getMemberAnalytics,
  getTrainerAnalytics,
  getRevenueAnalytics,
  getActivityFeed
} = require('../controllers/analytics.controller');

// Import middleware
const { authenticate, authorize } = require('../middleware/auth');


// ============================================
// ROUTES
// ============================================

/**
 * @route   GET /api/analytics/dashboard
 * @desc    Get high-level dashboard overview statistics
 * @access  Private (Admin only)
 * @returns {
 *   overview: {
 *     totalMembers: number,
 *     totalTrainers: number,
 *     todayAttendance: number,
 *     currentlyInGym: number,
 *     expiringMemberships: number
 *   },
 *   membershipStatus: { active, paused, expired },
 *   recentActivity: { attendanceLastWeek: number }
 * }
 */
router.get(
  '/dashboard',
  authenticate,
  authorize(['admin']),
  getDashboardOverview
);


/**
 * @route   GET /api/analytics/attendance
 * @desc    Get attendance statistics and trends
 * @access  Private (Admin only)
 * @query   {
 *   days: number (optional, default: 30)
 * }
 * @returns {
 *   summary: { totalAttendances, uniqueMembers, avgPerDay, etc. },
 *   dailyAttendance: array of { date, count },
 *   peakHours: array of { hour, count }
 * }
 */
router.get(
  '/attendance',
  authenticate,
  authorize(['admin']),
  getAttendanceAnalytics
);


/**
 * @route   GET /api/analytics/members
 * @desc    Get member-related analytics
 * @access  Private (Admin only)
 * @returns {
 *   membersByStatus: { active, paused, expired },
 *   membersByType: { monthly, quarterly, yearly },
 *   newMembers: number,
 *   unassignedMembers: number,
 *   avgAttendancePerMember: number
 * }
 */
router.get(
  '/members',
  authenticate,
  authorize(['admin']),
  getMemberAnalytics
);


/**
 * @route   GET /api/analytics/trainers
 * @desc    Get trainer-related analytics
 * @access  Private (Admin only)
 * @returns {
 *   summary: {
 *     totalTrainers,
 *     totalCapacity,
 *     totalAssigned,
 *     availableSlots,
 *     avgCapacityUsage,
 *     specializations,
 *     fullTimeTrainers,
 *     partTimeTrainers,
 *     contractTrainers
 *   },
 *   topTrainers: array of top 5 trainers by member count
 * }
 */
router.get(
  '/trainers',
  authenticate,
  authorize(['admin']),
  getTrainerAnalytics
);


/**
 * @route   GET /api/analytics/revenue
 * @desc    Get revenue projections and analytics
 * @access  Private (Admin only)
 * @returns {
 *   monthlyRecurringRevenue: number,
 *   projectedAnnualRevenue: number,
 *   membershipBreakdown: { monthly, quarterly, yearly },
 *   expiringThisMonth: number,
 *   potentialRenewalRevenue: number
 * }
 */
router.get(
  '/revenue',
  authenticate,
  authorize(['admin']),
  getRevenueAnalytics
);


/**
 * @route   GET /api/analytics/activity-feed
 * @desc    Get recent activity feed for dashboard
 * @access  Private (Admin only)
 * @query   {
 *   limit: number (optional, default: 10)
 * }
 * @returns {
 *   activities: array of recent activities
 * }
 */
router.get(
  '/activity-feed',
  authenticate,
  authorize(['admin']),
  getActivityFeed
);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;