const express = require('express');
const router = express.Router();
const recipientController = require('../controllers/recipientController');
const { authMiddleware } = require('../middleware/auth');

// Get nearby hospitals
router.get('/nearby-hospitals', authMiddleware, recipientController.getNearbyHospitals);

// Create donation request
router.post('/requests', authMiddleware, recipientController.createRequest);

// Get my requests
router.get('/my-requests', authMiddleware, recipientController.getMyRequests);

module.exports = router;
