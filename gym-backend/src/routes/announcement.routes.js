// ============================================
// ANNOUNCEMENT ROUTES
// ============================================

const express = require('express');
const router = express.Router();
const { createAnnouncement, getAllAnnouncements, getAdminAnnouncements, deleteAnnouncement } = require('../controllers/announcement.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { seedProtection } = require('../middleware/seedProtection');
const Announcement = require('../models/Announcement');

// All roles can view active announcements
router.get('/', authenticate, authorize(['admin', 'trainer', 'member']), getAllAnnouncements);

// Admin-only: view all (inc inactive)
router.get('/admin', authenticate, authorize(['admin']), getAdminAnnouncements);

// Admin creates
router.post('/', authenticate, authorize(['admin']), createAnnouncement);

// Admin deletes
router.delete('/:id', authenticate, seedProtection(Announcement), authorize(['admin']), deleteAnnouncement);

module.exports = router;
