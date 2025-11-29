const express = require('express');
const router = express.Router();
const requestController = require('../controllers/requestController');
const { authMiddleware, authorize } = require('../middleware/auth');
const { validateDonationRequest } = require('../middleware/validation');

// @route   POST /api/requests
// @desc    Create donation request
// @access  Private (Hospitals only)
router.post('/', authMiddleware, authorize('hospital'), validateDonationRequest, requestController.createRequest);

// @route   GET /api/requests/:requestId
// @desc    Get request details
// @access  Private
router.get('/:requestId', authMiddleware, requestController.getRequest);

// @route   PUT /api/requests/:requestId
// @desc    Update donation request
// @access  Private (Hospital that created the request)
router.put('/:requestId', authMiddleware, authorize('hospital'), requestController.updateRequest);

// @route   GET /api/requests/nearby
// @desc    Get nearby donation requests by blood type
// @access  Private
router.get('/nearby', authMiddleware, requestController.getNearbyRequests);

// @route   DELETE /api/requests/:requestId
// @desc    Cancel donation request
// @access  Private (Hospital that created the request)
router.delete('/:requestId', authMiddleware, authorize('hospital'), requestController.deleteRequest);

// @route   POST /api/requests/:requestId/find-matches
// @desc    Find matching donors for request
// @access  Private (Hospital that created the request)
router.post('/:requestId/find-matches', authMiddleware, authorize('hospital'), requestController.findMatches);

module.exports = router;