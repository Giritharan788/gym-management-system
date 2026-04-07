// ============================================
// PROGRESS LOG ROUTES - PROGRESS TRACKING ENDPOINTS
// ============================================

// Import Express Router
const express = require('express');
const router = express.Router();

// Import controller functions
const {
  createProgressLog,
  getAllProgressLogs,
  getProgressLogById,
  getMemberProgress,
  getMyProgress,
  getProgressAnalytics,
  updateProgressLog,
  deleteProgressLog,
  addTrainerComment
} = require('../controllers/progress.controller');

// Import middleware
const { authenticate, authorize } = require('../middleware/auth');
const { seedProtection } = require('../middleware/seedProtection');
const ProgressLog = require('../models/ProgressLog');


// ============================================
// ROUTES
// ============================================

/**
 * @route   POST /api/progress
 * @desc    Create a new progress log entry
 * @access  Private (Member only - members log their own progress)
 * @body    {
 *   memberId: string (required),
 *   weight: number (required, in kg),
 *   date: date (optional, defaults to now),
 *   measurements: {
 *     chest: number (optional),
 *     waist: number (optional),
 *     hips: number (optional),
 *     biceps: number (optional),
 *     thighs: number (optional),
 *     calves: number (optional)
 *   },
 *   memberNotes: string (optional)
 * }
 */
router.post(
  '/',
  authenticate,
  authorize(['member']),
  createProgressLog
);


/**
 * @route   GET /api/progress
 * @desc    Get all progress logs with optional filters
 * @access  Private (Admin/Trainer)
 * @query   {
 *   memberId: string (optional),
 *   startDate: date (optional),
 *   endDate: date (optional),
 *   page: number (optional, default: 1),
 *   limit: number (optional, default: 20)
 * }
 */
router.get(
  '/',
  authenticate,
  authorize(['admin', 'trainer']),
  getAllProgressLogs
);


/**
 * @route   GET /api/progress/my-progress
 * @desc    Get logged-in member's own progress history
 * @access  Private (Member role)
 * @query   {
 *   limit: number (optional, default: 30)
 * }
 * NOTE: This route must come BEFORE /analytics/:memberId and /:id
 *       Otherwise Express thinks "my-progress" is a memberId
 */
router.get(
  '/my-progress',
  authenticate,
  authorize(['member']),
  getMyProgress
);


/**
 * @route   GET /api/progress/analytics/:memberId
 * @desc    Get detailed analytics for a member's progress
 * @access  Private (Admin/Trainer/Member themselves)
 * @params  {
 *   memberId: string (Member ID)
 * }
 * @query   {
 *   startDate: date (optional),
 *   endDate: date (optional)
 * }
 * @returns {
 *   totalLogs: number,
 *   dateRange: { start, end, days },
 *   weight: {
 *     initial: number,
 *     current: number,
 *     change: number,
 *     average: number,
 *     min: number,
 *     max: number,
 *     trend: 'gaining' | 'losing' | 'stable'
 *   },
 *   measurements: { chest, waist, hips, biceps, thighs, calves },
 *   logs: array of progress data points (for charts)
 * }
 * NOTE: This route must come BEFORE /member/:memberId and /:id
 *       Otherwise Express would match "/analytics" as :id
 */
router.get(
  '/analytics/:memberId',
  authenticate,
  authorize(['admin', 'trainer', 'member']),
  getProgressAnalytics
);


/**
 * @route   GET /api/progress/member/:memberId
 * @desc    Get progress history for a specific member
 * @access  Private (Admin/Trainer/Member themselves)
 * @params  {
 *   memberId: string (Member ID)
 * }
 * @query   {
 *   limit: number (optional, default: 30)
 * }
 * NOTE: This route must come BEFORE /:id route
 *       Otherwise Express would match "/member" as :id value
 */
router.get(
  '/member/:memberId',
  authenticate,
  authorize(['admin', 'trainer', 'member']),
  getMemberProgress
);


/**
 * @route   GET /api/progress/:id
 * @desc    Get a single progress log by ID
 * @access  Private (Admin/Trainer/Member themselves)
 * @params  {
 *   id: string (Progress Log ID)
 * }
 */
router.get(
  '/:id',
  authenticate,
  authorize(['admin', 'trainer', 'member']),
  getProgressLogById
);


/**
 * @route   PATCH /api/progress/:id
 * @desc    Update a progress log entry
 * @access  Private (Member who created it only)
 * @params  {
 *   id: string (Progress Log ID)
 * }
 * @body    {
 *   weight: number (optional),
 *   measurements: object (optional),
 *   memberNotes: string (optional)
 * }
 * @notes   - Members can only update their own self-logged entries
 */
/**
 * @route   PATCH /api/progress/:id/comment
 * @desc    Trainer adds a comment on a progress log
 * @access  Private (Trainer only)
 */
router.patch(
  '/:id/comment',
  authenticate,
  seedProtection(ProgressLog),
  authorize(['trainer']),
  addTrainerComment
);


router.patch(
  '/:id',
  authenticate,
  seedProtection(ProgressLog),
  authorize(['member']),
  updateProgressLog
);


/**
 * @route   DELETE /api/progress/:id
 * @desc    Delete a progress log entry
 * @access  Private (Admin/Member who created it)
 * @params  {
 *   id: string (Progress Log ID)
 * }
 * @notes   - Admins can delete any log
 *          - Members can delete their own self-logged entries
 */
router.delete(
  '/:id',
  authenticate,
  seedProtection(ProgressLog),
  authorize(['admin', 'member']),
  deleteProgressLog
);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;