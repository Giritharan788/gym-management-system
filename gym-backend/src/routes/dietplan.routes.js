// ============================================
// DIET PLAN ROUTES
// ============================================

const express = require('express');
const router = express.Router();
const { createDietPlan, getAllDietPlans, getMyDietPlan, updateDietPlan, deleteDietPlan } = require('../controllers/dietplan.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { seedProtection } = require('../middleware/seedProtection');
const DietPlan = require('../models/DietPlan');

// Trainer creates a diet plan
router.post('/', authenticate, authorize(['trainer']), createDietPlan);

// Admin/Trainer list all plans
router.get('/', authenticate, authorize(['admin', 'trainer']), getAllDietPlans);

// Member views own diet plan (BEFORE /:id)
router.get('/my-plan', authenticate, authorize(['member']), getMyDietPlan);

// Trainer updates a plan
router.patch('/:id', authenticate, seedProtection(DietPlan), authorize(['trainer']), updateDietPlan);

// Admin/Trainer deletes a plan
router.delete('/:id', authenticate, seedProtection(DietPlan), authorize(['admin', 'trainer']), deleteDietPlan);

module.exports = router;
