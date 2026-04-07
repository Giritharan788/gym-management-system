// ============================================
// ORGANIZATION ROUTES - ONBOARDING & SETTINGS
// ============================================

const express = require('express');
const router = express.Router();

const {
  createOrganization,
  checkSlugAvailability,
  getOrganizationSettings,
  updateOrganizationSettings
} = require('../controllers/organization.controller');

const { authenticate, authorize } = require('../middleware/auth');
const demoProtection = require('../middleware/demoProtection');


// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

/**
 * @route   POST /api/organizations
 * @desc    Register a new gym organization + first admin
 * @access  Public
 * @body    { gymName, slug?, ownerName, email, phone, address?, adminName, adminEmail, adminPassword, otp }
 */
router.post('/', createOrganization);

/**
 * @route   GET /api/organizations/check-slug/:slug
 * @desc    Check if a slug is available
 * @access  Public
 */
router.get('/check-slug/:slug', checkSlugAvailability);


// ============================================
// PROTECTED ROUTES (Admin only)
// ============================================

/**
 * @route   GET /api/organizations/settings
 * @desc    Get current organization settings
 * @access  Private (Admin only)
 */
router.get('/settings', authenticate, authorize(['admin']), getOrganizationSettings);

/**
 * @route   PATCH /api/organizations/settings
 * @desc    Update organization settings (name, slug, etc.)
 * @access  Private (Admin only)
 */
router.patch('/settings', authenticate, demoProtection, authorize(['admin']), updateOrganizationSettings);


// ============================================
// EXPORT ROUTER
// ============================================

module.exports = router;
