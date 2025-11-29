const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const { authMiddleware } = require('../middleware/auth');

// Auto-list user as available for help
router.post('/auto-list', authMiddleware, profileController.autoList);

// Get current user profile
router.get('/', authMiddleware, profileController.getProfile);

// Update user profile
router.put('/', authMiddleware, profileController.updateProfile);

module.exports = router;