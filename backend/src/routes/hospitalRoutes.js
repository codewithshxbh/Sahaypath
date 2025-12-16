const express = require('express');
const router = express.Router();
const hospitalController = require('../controllers/hospitalController');
const { authMiddleware, authorize } = require('../middleware/auth');
const { validateHospitalProfile } = require('../middleware/validation');

// @route   GET /api/hospitals
// @desc    Get all hospitals (for listings)
// @access  Public
router.get('/', hospitalController.getAllHospitals);

// @route   POST /api/hospitals/profile
// @desc    Create hospital profile
// @access  Private (Hospitals only)
router.post('/profile', authMiddleware, authorize('hospital'), validateHospitalProfile, hospitalController.createProfile);

// @route   GET /api/hospitals/profile
// @desc    Get hospital profile
// @access  Private (Hospitals only)
router.get('/profile', authMiddleware, authorize('hospital'), hospitalController.getProfile);

// @route   PUT /api/hospitals/profile
// @desc    Update hospital profile
// @access  Private (Hospitals only)
router.put('/profile', authMiddleware, authorize('hospital'), hospitalController.updateProfile);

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

// @route   GET /api/hospitals/requests/pending
// @desc    Get pending donation requests for hospital
// @access  Private (Hospitals only)
router.get('/requests/pending', authMiddleware, authorize('hospital'), hospitalController.getPendingRequests);

// @route   GET /api/hospitals/requests/accepted
// @desc    Get accepted donation requests for hospital
// @access  Private (Hospitals only)
router.get('/requests/accepted', authMiddleware, authorize('hospital'), hospitalController.getAcceptedRequests);

// @route   GET /api/hospitals/requests/needy
// @desc    Get needy requests for hospital assignment
// @access  Private (Hospitals only)
router.get('/requests/needy', authMiddleware, authorize('hospital'), hospitalController.getNeedyRequests);

// @route   GET /api/hospitals/requests/completed
// @desc    Get completed donation requests for hospital
// @access  Private (Hospitals only)
router.get('/requests/completed', authMiddleware, authorize('hospital'), hospitalController.getCompletedRequests);

// @route   POST /api/hospitals/requests/:requestId/accept
// @desc    Accept a donation request
// @access  Private (Hospitals only)
router.post('/requests/:requestId/accept', authMiddleware, authorize('hospital'), hospitalController.acceptRequest);

// @route   POST /api/hospitals/requests/:requestId/reject
// @desc    Reject a donation request
// @access  Private (Hospitals only)
router.post('/requests/:requestId/reject', authMiddleware, authorize('hospital'), hospitalController.rejectRequest);

// @route   POST /api/hospitals/assign
// @desc    Assign hospital for needy-donor match
// @access  Private (Hospitals only)
router.post('/assign', authMiddleware, authorize('hospital'), hospitalController.assignHospital);

// New workflow routes
// @route   GET /api/hospitals/requests/pending-workflow
// @desc    Get pending requests sent to this hospital
// @access  Private (Hospitals only)
router.get('/requests/pending-workflow', authMiddleware, authorize('hospital'), hospitalController.getPendingRequests);

// @route   GET /api/hospitals/requests/:requestId/available-donors
// @desc    Get available donors for a specific request
// @access  Private (Hospitals only)
router.get('/requests/:requestId/available-donors', authMiddleware, authorize('hospital'), hospitalController.getAvailableDonors);

// @route   POST /api/hospitals/requests/assign-donor
// @desc    Assign a donor to a request
// @access  Private (Hospitals only)
router.post('/requests/assign-donor', authMiddleware, authorize('hospital'), hospitalController.assignDonor);

// @route   POST /api/hospitals/requests/make-public
// @desc    Make a request public for volunteers
// @access  Private (Hospitals only)
router.post('/requests/make-public', authMiddleware, authorize('hospital'), hospitalController.makeRequestPublic);

// @route   POST /api/hospitals/appointments/schedule
// @desc    Schedule appointment for donation
// @access  Private (Hospitals only)
router.post('/appointments/schedule', authMiddleware, authorize('hospital'), hospitalController.scheduleAppointment);

module.exports = router;