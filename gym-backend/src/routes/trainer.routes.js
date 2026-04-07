// ============================================
// TRAINER ROUTES - TRAINER MANAGEMENT ENDPOINTS
// ============================================

// Import Express Router
const express = require('express');
const router = express.Router();

// Import controller functions
const {
  createTrainer,
  getAllTrainers,
  getTrainerById,
  getTrainerMembers,
  updateTrainer,
  deleteTrainer,
  getTrainerStats
} = require('../controllers/trainer.controller');

// Import middleware
const { authenticate, authorize } = require('../middleware/auth');
const { seedProtection } = require('../middleware/seedProtection');
const Trainer = require('../models/Trainer');


// ============================================
// ROUTES
// ============================================

/**
 * @route   POST /api/trainers
 * @desc    Create a new trainer (creates User + Trainer profile)
 * @access  Private (Admin only)
 * @body    {
 *   name: string (required),
 *   email: string (required),
 *   password: string (required, min 8 chars),
 *   specialization: array of strings (required),
 *   certifications: array of strings (optional),
 *   experience: number (optional),
 *   bio: string (optional),
 *   employmentType: string (optional, default: 'full-time'),
 *   joinDate: date (optional),
 *   hourlyRate: number (optional),
 *   maxMembers: number (optional, default: 20)
 * }
 * @returns {
 *   status: 'success',
 *   message: string,
 *   data: { trainer: Trainer object with populated userId }
 * }
 */
router.post(
  '/',
  authenticate,
  authorize(['admin']),
  createTrainer
);


/**
 * @route   GET /api/trainers
 * @desc    Get all trainers in organization with optional filters
 * @access  Private (Admin and Trainer)
 * @query   {
 *   specialization: string (optional),
 *   employmentType: string (optional),
 *   availableOnly: boolean (optional, shows trainers with available capacity),
 *   page: number (optional, default: 1),
 *   limit: number (optional, default: 10)
 * }
 * @returns {
 *   status: 'success',
 *   data: {
 *     trainers: array of Trainer objects,
 *     pagination: { currentPage, totalPages, totalTrainers, trainersPerPage }
 *   }
 * }
 */
router.get(
  '/',
  authenticate,
  authorize(['admin', 'trainer']),
  getAllTrainers
);


/**
 * @route   GET /api/trainers/stats
 * @desc    Get trainer statistics for the organization
 * @access  Private (Admin only)
 * @returns {
 *   status: 'success',
 *   data: {
 *     totalTrainers: number,
 *     activeTrainers: number,
 *     totalMembersAssigned: number,
 *     avgMembersPerTrainer: number,
 *     trainersBySpecialization: object,
 *     trainersByEmploymentType: object,
 *     capacityStats: { totalCapacity, usedCapacity, availableCapacity }
 *   }
 * }
 * NOTE: This route must come BEFORE /:id route
 *       Otherwise Express thinks "stats" is an :id value
 */
router.get(
  '/stats',
  authenticate,
  authorize(['admin']),
  getTrainerStats
);


/**
 * @route   GET /api/trainers/:id/members
 * @desc    Get members assigned to a specific trainer
 * @access  Private (Admin, Trainer themselves)
 * @params  {
 *   id: string (Trainer ID)
 * }
 * @returns {
 *   status: 'success',
 *   data: {
 *     trainer: { id, name, currentMembers, maxMembers, availableCapacity },
 *     members: array of Member objects with populated userId,
 *     count: number
 *   }
 * }
 * NOTE: This route must come BEFORE /:id route
 *       Otherwise Express would match "/members" as :id value
 */
router.get(
  '/:id/members',
  authenticate,
  authorize(['admin', 'trainer']),
  getTrainerMembers
);


/**
 * @route   GET /api/trainers/:id
 * @desc    Get a single trainer by ID
 * @access  Private (Admin, Trainer themselves)
 * @params  {
 *   id: string (Trainer ID)
 * }
 * @returns {
 *   status: 'success',
 *   data: {
 *     trainer: Trainer object with populated userId
 *   }
 * }
 * @errors  {
 *   404: 'Trainer not found',
 *   403: 'You can only view your own profile' (if trainer tries to view another's profile)
 * }
 */
router.get(
  '/:id',
  authenticate,
  authorize(['admin', 'trainer']),
  getTrainerById
);


/**
 * @route   PATCH /api/trainers/:id
 * @desc    Update trainer information
 * @access  Private (Admin only)
 * @params  {
 *   id: string (Trainer ID)
 * }
 * @body    {
 *   specialization: array (optional),
 *   certifications: array (optional),
 *   experience: number (optional),
 *   bio: string (optional),
 *   employmentType: string (optional),
 *   hourlyRate: number (optional),
 *   maxMembers: number (optional, cannot be less than current members)
 * }
 * @returns {
 *   status: 'success',
 *   message: 'Trainer updated successfully',
 *   data: {
 *     trainer: Updated Trainer object with populated userId
 *   }
 * }
 * @errors  {
 *   404: 'Trainer not found',
 *   400: 'Cannot set max members below current assigned members'
 * }
 */
router.patch(
  '/:id',
  authenticate,
  seedProtection(Trainer),
  authorize(['admin']),
  updateTrainer
);


/**
 * @route   DELETE /api/trainers/:id
 * @desc    Soft delete a trainer
 * @access  Private (Admin only)
 * @params  {
 *   id: string (Trainer ID)
 * }
 * @returns {
 *   status: 'success',
 *   message: 'Trainer deleted successfully'
 * }
 * @errors  {
 *   404: 'Trainer not found',
 *   400: 'Cannot delete trainer. X members are currently assigned. Please reassign them first.'
 * }
 * @note    Performs soft delete - sets isActive to false for both Trainer and User
 *          Updates organization trainer count
 *          Cannot delete trainer if they have assigned members
 */
router.delete(
  '/:id',
  authenticate,
  seedProtection(Trainer),
  authorize(['admin']),
  deleteTrainer
);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;
