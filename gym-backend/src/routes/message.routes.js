// ============================================
// MESSAGE ROUTES - CHAT
// ============================================

const express = require('express');
const router = express.Router();
const { sendMessage, getConversation, getMyConversations } = require('../controllers/message.controller');
const { authenticate, authorize } = require('../middleware/auth');

// Get all conversations (for sidebar listing)
router.get('/conversations', authenticate, authorize(['trainer', 'member']), getMyConversations);

// Get conversation with a specific user
router.get('/:otherId', authenticate, authorize(['trainer', 'member']), getConversation);

// Send a message
router.post('/', authenticate, authorize(['trainer', 'member']), sendMessage);

module.exports = router;
