const express = require('express');
const router = express.Router();
const { fixInvalidData } = require('../controllers/cleanupController');

// Temporary cleanup endpoint
router.post('/fix-data', fixInvalidData);

module.exports = router;