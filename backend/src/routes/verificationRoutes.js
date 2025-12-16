const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');
const { authMiddleware } = require('../middleware/auth');
const uploadMiddleware = require('../middleware/upload');

// All verification routes require authentication
router.use(authMiddleware);

// @route   POST /api/verification/upload
// @desc    Upload and process document for verification
// @access  Private
router.post('/upload', uploadMiddleware.single('document'), verificationController.uploadDocument);

// @route   GET /api/verification/:verificationId
// @desc    Get verification status by verification ID
// @access  Private
router.get('/:verificationId', verificationController.getVerificationStatus);

// @route   GET /api/verification/user/status
// @desc    Get all verification statuses for current user
// @access  Private
router.get('/user/status', verificationController.getCurrentUserVerificationStatus);

module.exports = router;