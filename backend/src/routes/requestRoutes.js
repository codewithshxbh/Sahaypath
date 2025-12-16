const express = require('express');
const router = express.Router();
const requestController = require('../controllers/requestController');
const { authMiddleware, authorize } = require('../middleware/auth');
const { validateDonationRequest } = require('../middleware/validation');

// @route   GET /api/requests
// @desc    Get all donation requests
// @access  Public
router.get('/', requestController.getDonationRequests);

// @route   POST /api/requests
// @desc    Create donation request
// @access  Private (Hospitals only)
router.post('/', authMiddleware, authorize('hospital'), validateDonationRequest, requestController.createRequest);

// @route   GET /api/requests/nearby
// @desc    Get nearby donation requests by blood type
// @access  Private
router.get('/nearby', authMiddleware, requestController.getNearbyRequests);

// @route   GET /api/requests/my-requests
// @desc    Get user's own donation requests
// @access  Private
router.get('/my-requests', authMiddleware, requestController.getMyRequests);

// @route   GET /api/requests/appointments
// @desc    Get user's appointments as requester
// @access  Private
router.get('/appointments', authMiddleware, requestController.getMyAppointments);

// @route   GET /api/requests/:requestId
// @desc    Get request details
// @access  Private
router.get('/:requestId', authMiddleware, requestController.getRequest);

// @route   PUT /api/requests/:requestId
// @desc    Update donation request
// @access  Private (Hospital that created the request)
router.put('/:requestId', authMiddleware, authorize('hospital'), requestController.updateRequest);

// @route   DELETE /api/requests/:requestId
// @desc    Cancel donation request
// @access  Private (Hospital that created the request)
router.delete('/:requestId', authMiddleware, authorize('hospital'), requestController.deleteRequest);

// @route   POST /api/requests/:requestId/find-matches
// @desc    Find matching donors for request
// @access  Private (Hospital that created the request)
router.post('/:requestId/find-matches', authMiddleware, authorize('hospital'), requestController.findMatches);

// @route   POST /api/requests/create
// @desc    Create donation request from donor (goes to hospital for approval)
// @access  Private (Donors only)
router.post('/create', authMiddleware, authorize('user'), requestController.createDonorRequest);

module.exports = router;