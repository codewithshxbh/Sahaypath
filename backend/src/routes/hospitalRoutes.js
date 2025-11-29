const express = require('express');
const router = express.Router();
const hospitalController = require('../controllers/hospitalController');
const { authMiddleware, authorize } = require('../middleware/auth');
const { validateHospitalProfile } = require('../middleware/validation');

// @route   POST /api/hospitals/profile
// @desc    Create hospital profile
// @access  Private (Hospitals only)
router.post('/profile', authMiddleware, authorize('hospital'), validateHospitalProfile, hospitalController.createProfile);

// @route   GET /api/hospitals/profile
// @desc    Get hospital profile
// @access  Private (Hospitals only)
router.get('/profile', authMiddleware, authorize('hospital'), hospitalController.getProfile);

// @route   GET /api/hospitals/inventory
// @desc    Get blood inventory
// @access  Private (Hospitals only)
router.get('/inventory', authMiddleware, authorize('hospital'), hospitalController.getInventory);

// @route   PUT /api/hospitals/inventory
// @desc    Update blood inventory
// @access  Private (Hospitals only)
router.put('/inventory', authMiddleware, authorize('hospital'), hospitalController.updateInventory);

// @route   GET /api/hospitals/requests
// @desc    Get hospital's donation requests
// @access  Private (Hospitals only)
router.get('/requests', authMiddleware, authorize('hospital'), hospitalController.getRequests);

// @route   GET /api/hospitals/dashboard
// @desc    Get hospital dashboard data
// @access  Private (Hospitals only)
router.get('/dashboard', authMiddleware, authorize('hospital'), hospitalController.getDashboard);

module.exports = router;