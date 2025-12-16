const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const { authMiddleware } = require('../middleware/auth');

// Update user availability status
router.put('/availability', authMiddleware, profileController.updateAvailability);

// Get current user profile
router.get('/', authMiddleware, profileController.getProfile);

// Update user profile
router.put('/', authMiddleware, profileController.updateProfile);

module.exports = router;