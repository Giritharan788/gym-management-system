// ============================================
// WORKOUT PLAN ROUTES - WORKOUT PLAN ENDPOINTS
// ============================================

// Import Express Router
const express = require('express');
const router = express.Router();

// Import controller functions
const {
  createWorkoutPlan,
  getAllWorkoutPlans,
  getWorkoutPlanById,
  getMemberActivePlan,
  getMyWorkoutPlan,
  updateWorkoutPlan,
  deleteWorkoutPlan
} = require('../controllers/workout.controller');

// Import middleware
const { authenticate, authorize } = require('../middleware/auth');
const { seedProtection } = require('../middleware/seedProtection');
const WorkoutPlan = require('../models/WorkoutPlan');


// ============================================
// ROUTES
// ============================================

/**
 * @route   POST /api/workout-plans
 * @desc    Create a new workout plan
 * @access  Private (Trainer only)
 * @body    {
 *   memberId: string (required),
 *   planName: string (required),
 *   days: array (required) [
 *     {
 *       dayNumber: number (1-7),
 *       dayName: string,
 *       workout: string (free-form text)
 *     }
 *   ],
 *   generalNotes: string (optional)
 * }
 * @returns {
 *   status: 'success',
 *   message: string,
 *   data: { workoutPlan: WorkoutPlan object }
 * }
 * @notes   - Automatically deactivates previous active plans for the member
 *          - Only one active plan per member
 *          - Trainer must be assigned to the member
 */
router.post(
  '/',
  authenticate,
  authorize(['trainer']),
  createWorkoutPlan
);


/**
 * @route   GET /api/workout-plans
 * @desc    Get all workout plans with optional filters
 * @access  Private (Admin/Trainer)
 * @query   {
 *   memberId: string (optional),
 *   activeOnly: boolean (optional, default: true),
 *   page: number (optional, default: 1),
 *   limit: number (optional, default: 10)
 * }
 * @returns {
 *   status: 'success',
 *   data: {
 *     plans: array of WorkoutPlan objects,
 *     pagination: { currentPage, totalPages, totalPlans, plansPerPage }
 *   }
 * }
 * @notes   - Trainers only see plans they created
 *          - Admins see all plans
 */
router.get(
  '/',
  authenticate,
  authorize(['admin', 'trainer']),
  getAllWorkoutPlans
);


/**
 * @route   GET /api/workout-plans/my-plan
 * @desc    Get logged-in member's active workout plan
 * @access  Private (Member role)
 * @returns {
 *   status: 'success',
 *   data: { plan: WorkoutPlan object }
 * }
 * NOTE: This route must come BEFORE /member/:memberId and /:id
 *       Otherwise Express thinks "my-plan" is a memberId
 */
router.get(
  '/my-plan',
  authenticate,
  authorize(['member']),
  getMyWorkoutPlan
);


/**
 * @route   GET /api/workout-plans/member/:memberId
 * @desc    Get active workout plan for a specific member
 * @access  Private (Admin/Trainer/Member themselves)
 * @params  {
 *   memberId: string (Member ID)
 * }
 * @returns {
 *   status: 'success',
 *   data: { plan: WorkoutPlan object }
 * }
 * NOTE: This route must come BEFORE /:id route
 *       Otherwise Express would match "/member" as :id value
 */
router.get(
  '/member/:memberId',
  authenticate,
  authorize(['admin', 'trainer', 'member']),
  getMemberActivePlan
);


/**
 * @route   GET /api/workout-plans/:id
 * @desc    Get a single workout plan by ID
 * @access  Private (Admin/Trainer who created it/Member who it's for)
 * @params  {
 *   id: string (Workout Plan ID)
 * }
 * @returns {
 *   status: 'success',
 *   data: { plan: WorkoutPlan object }
 * }
 * @errors  {
 *   404: 'Workout plan not found',
 *   403: 'You can only view your own workout plan' (member),
 *   403: 'You can only view workout plans you created' (trainer)
 * }
 */
router.get(
  '/:id',
  authenticate,
  authorize(['admin', 'trainer', 'member']),
  getWorkoutPlanById
);


/**
 * @route   PATCH /api/workout-plans/:id
 * @desc    Update a workout plan
 * @access  Private (Trainer who created it only)
 * @params  {
 *   id: string (Workout Plan ID)
 * }
 * @body    {
 *   planName: string (optional),
 *   days: array (optional),
 *   generalNotes: string (optional)
 * }
 * @returns {
 *   status: 'success',
 *   message: 'Workout plan updated successfully',
 *   data: { plan: Updated WorkoutPlan object }
 * }
 * @notes   - Only the trainer who created the plan can update it
 *          - Updates lastUpdatedAt timestamp automatically
 */
router.patch(
  '/:id',
  authenticate,
  seedProtection(WorkoutPlan),
  authorize(['trainer']),
  updateWorkoutPlan
);


/**
 * @route   DELETE /api/workout-plans/:id
 * @desc    Delete a workout plan (soft delete)
 * @access  Private (Admin/Trainer who created it)
 * @params  {
 *   id: string (Workout Plan ID)
 * }
 * @returns {
 *   status: 'success',
 *   message: 'Workout plan deleted successfully'
 * }
 * @notes   - Performs soft delete (sets isActive to false)
 *          - Plan data is preserved in database
 *          - Admins can delete any plan
 *          - Trainers can only delete plans they created
 */
router.delete(
  '/:id',
  authenticate,
  seedProtection(WorkoutPlan),
  authorize(['admin', 'trainer']),
  deleteWorkoutPlan
);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;