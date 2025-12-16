const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const lightgbmMatchingService = require('../services/lightgbmMatchingService');
const db = require('../config/database');

/**
 * POST /api/matching/ml
 * Use LightGBM ML model to find optimal donor matches
 */
router.post('/ml', authMiddleware, async (req, res) => {
  try {
    const { request, donors } = req.body;

    if (!request || !donors) {
      return res.status(400).json({
        success: false,
        message: 'Request and donors data required'
      });
    }

    console.log(`🤖 ML matching: ${donors.length} donors for ${request.bloodType} request`);

    // Call LightGBM matching service
    const matches = await lightgbmMatchingService.findMatches(request, donors);

    res.json({
      success: true,
      matches,
      totalEligible: matches.length,
      algorithm: 'lightgbm',
      modelVersion: 'v1.0'
    });

  } catch (error) {
    console.error('❌ ML matching error:', error);
    res.status(500).json({
      success: false,
      message: 'ML matching service error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * POST /api/matching/request/:requestId
 * Find matches for a specific donation request
 */
router.post('/request/:requestId', authMiddleware, async (req, res) => {
  try {
    const { requestId } = req.params;

    // Get request details
    const requestQuery = `
      SELECT 
        dr.*,
        hp.latitude as hospital_latitude,
        hp.longitude as hospital_longitude,
        hp.city as hospital_city
      FROM donation_requests dr
      JOIN hospital_profiles hp ON dr.hospital_id = hp.user_id
      WHERE dr.id = ?
    `;
    
    const requests = await db.query(requestQuery, [requestId]);
    
    if (requests.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Request not found'
      });
    }

    const donationRequest = requests[0];

    // Get eligible donors
    const donorQuery = `
      SELECT 
        dp.*,
        u.email,
        u.phone
      FROM donor_profiles dp
      JOIN users u ON dp.user_id = u.id
      WHERE dp.availability_status = 'available'
        AND u.is_active = TRUE
    `;

    const donors = await db.query(donorQuery);

    console.log(`🔍 Finding matches for request ${requestId}: ${donors.length} total donors`);

    // Prepare request object for ML service
    const request = {
      blood_type: donationRequest.blood_type,
      urgency_level: donationRequest.urgency_level,
      latitude: donationRequest.hospital_latitude,
      longitude: donationRequest.hospital_longitude,
      city: donationRequest.hospital_city,
      units_needed: donationRequest.units_needed,
      required_by: donationRequest.required_by
    };

    // Call LightGBM matching service
    const matches = await lightgbmMatchingService.findMatches(request, donors);

    res.json({
      success: true,
      request: {
        id: requestId,
        bloodType: donationRequest.blood_type,
        urgency: donationRequest.urgency_level,
        unitsNeeded: donationRequest.units_needed
      },
      matches,
      totalEligible: matches.length,
      algorithm: 'lightgbm-ml'
    });

  } catch (error) {
    console.error('❌ Request matching error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to find matches',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/matching/model/info
 * Get information about the ML model
 */
router.get('/model/info', authMiddleware, async (req, res) => {
  try {
    res.json({
      success: true,
      model: {
        name: 'LightGBM Blood Donor Matcher',
        version: '1.0',
        algorithm: 'Gradient Boosting Decision Trees',
        features: 15,
        featureList: [
          'Blood type compatibility score',
          'Normalized distance',
          'Urgency level',
          'Donor experience',
          'Time preference match',
          'Availability status',
          'Emergency contact match',
          'Days since last donation',
          'Units needed',
          'Donor blood type encoding',
          'Request blood type encoding',
          'Same city bonus',
          'Weight factor',
          'Medical conditions penalty',
          'Age factor'
        ],
        trained: true,
        accuracy: 'Optimized for blood donation matching',
        fallback: 'Rule-based algorithm if ML unavailable'
      }
    });
  } catch (error) {
    console.error('❌ Model info error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get model info'
    });
  }
});

module.exports = router;
