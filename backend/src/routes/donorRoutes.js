const express = require('express');
const router = express.Router();
const donorController = require('../controllers/donorController');
const { authMiddleware, authorize } = require('../middleware/auth');
const { validateDonorProfile } = require('../middleware/validation');

// @route   POST /api/donors/profile
// @desc    Create donor profile
// @access  Private (Users only)
router.post('/profile', authMiddleware, authorize('user'), validateDonorProfile, donorController.createProfile);

// @route   GET /api/donors/profile
// @desc    Get donor profile
// @access  Private (Users only)
router.get('/profile', authMiddleware, authorize('user'), donorController.getProfile);

// @route   PUT /api/donors/profile
// @desc    Update donor profile
// @access  Private (Users only)
router.put('/profile', authMiddleware, authorize('user'), donorController.updateProfile);

// @route   GET /api/donors
// @desc    Get all donors (for listings)
// @access  Public
router.get('/', donorController.getAllDonors);

// @route   GET /api/donors/available
// @desc    Get available donors (for public viewing)
// @access  Public
router.get('/available', donorController.getAvailableDonors);

// @route   GET /api/donors/nearby
// @desc    Find nearby donors (for hospitals)
// @access  Private (Hospitals only)
router.get('/nearby', authMiddleware, authorize('hospital'), donorController.findNearbyDonors);

// @route   GET /api/donors/history
// @desc    Get donor's donation history
// @access  Private (Users only)
router.get('/history', authMiddleware, authorize('user'), donorController.getDonationHistory);

// @route   PUT /api/donors/availability
// @desc    Update availability status
// @access  Private (Users only)
router.put('/availability', authMiddleware, authorize('user'), donorController.updateAvailability);

// @route   PUT /api/donors/visibility
// @desc    Update donor visibility in public list
// @access  Private (Users only)
router.put('/visibility', authMiddleware, authorize('user'), donorController.updateDonorVisibility);

// New workflow routes
// @route   GET /api/donors/requests/public
// @desc    Get public requests that donors can volunteer for
// @access  Private (Users only)
router.get('/requests/public', authMiddleware, authorize('user'), donorController.getPublicRequests);

// @route   POST /api/donors/requests/volunteer
// @desc    Volunteer for a public request
// @access  Private (Users only)
router.post('/requests/volunteer', authMiddleware, authorize('user'), donorController.volunteerForRequest);

// @route   GET /api/donors/requests/my-donations
// @desc    Get donor's assigned and volunteered requests
// @access  Private (Users only)
router.get('/requests/my-donations', authMiddleware, authorize('user'), donorController.getMyDonationRequests);

// @route   GET /api/donors/appointments
// @desc    Get donor's scheduled appointments
// @access  Private (Users only)
router.get('/appointments', authMiddleware, authorize('user'), donorController.getMyAppointments);

module.exports = router;