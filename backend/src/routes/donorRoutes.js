const express = require('express');
const router = express.Router();
const donorController = require('../controllers/donorController');
const { authMiddleware, authorize } = require('../middleware/auth');
const { validateDonorProfile } = require('../middleware/validation');

// @route   POST /api/donors/profile
// @desc    Create donor profile
// @access  Private (Donors only)
router.post('/profile', authMiddleware, authorize('donor'), validateDonorProfile, donorController.createProfile);

// @route   GET /api/donors/profile
// @desc    Get donor profile
// @access  Private (Donors only)
router.get('/profile', authMiddleware, authorize('donor'), donorController.getProfile);

// @route   PUT /api/donors/profile
// @desc    Update donor profile
// @access  Private (Donors only)
router.put('/profile', authMiddleware, authorize('donor'), donorController.updateProfile);

// @route   GET /api/donors/nearby
// @desc    Find nearby donors (for hospitals)
// @access  Private (Hospitals only)
router.get('/nearby', authMiddleware, authorize('hospital'), donorController.findNearbyDonors);

// @route   GET /api/donors/history
// @desc    Get donor's donation history
// @access  Private (Donors only)
router.get('/history', authMiddleware, authorize('donor'), donorController.getDonationHistory);

// @route   PUT /api/donors/availability
// @desc    Update availability status
// @access  Private (Donors only)
router.put('/availability', authMiddleware, authorize('donor'), donorController.updateAvailability);

module.exports = router;