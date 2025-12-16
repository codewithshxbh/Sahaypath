const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

class RecipientController {
  // Get nearby hospitals based on user location
  async getNearbyHospitals(req, res) {
    try {
      const { city, district, state, bloodType } = req.query;

      if (!city || !state) {
        return res.status(400).json({
          success: false,
          message: 'City and state are required'
        });
      }

      // Find hospitals in same city first, then district, then state
      let hospitals = await db.query(
        `SELECT hp.*, u.email, u.phone,
          CASE 
            WHEN hp.city = ? THEN 1
            WHEN hp.district = ? THEN 2
            WHEN hp.state = ? THEN 3
            ELSE 4
          END as proximity_score
        FROM hospital_profiles hp
        JOIN users u ON hp.user_id = u.id
        WHERE (hp.city = ? OR hp.district = ? OR hp.state = ?)
        AND u.is_active = 1
        ORDER BY proximity_score ASC, hp.hospital_name ASC
        LIMIT 10`,
        [city, district, state, city, district, state]
      );

      // Add blood availability info if bloodType is provided
      if (bloodType && hospitals.length > 0) {
        const hospitalIds = hospitals.map(h => h.id);
        const placeholders = hospitalIds.map(() => '?').join(',');
        
        const inventory = await db.query(
          `SELECT hospital_id, blood_type, current_units 
           FROM blood_inventory 
           WHERE hospital_id IN (${placeholders}) AND blood_type = ?`,
          [...hospitalIds, bloodType]
        );

        const inventoryMap = {};
        inventory.forEach(inv => {
          inventoryMap[inv.hospital_id] = inv.current_units;
        });

        hospitals = hospitals.map(h => ({
          ...h,
          blood_units_available: inventoryMap[h.id] || 0
        }));
      }

      res.json({
        success: true,
        hospitals,
        message: hospitals.length > 0 ? 'Hospitals found' : 'No hospitals found in your area'
      });

    } catch (error) {
      console.error('Get nearby hospitals error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch nearby hospitals'
      });
    }
  }

  // Create blood donation request
  async createRequest(req, res) {
    try {
      const { userId } = req.user;
      const {
        hospitalId,
        patientName,
        patientAge,
        bloodType,
        unitsNeeded,
        urgency,
        medicalReason,
        requiredBy,
        contactPerson,
        contactPhone
      } = req.body;

      console.log('Create request data:', req.body);

      // Map frontend urgency values to database ENUM values
      const urgencyMap = {
        'critical': 'critical',
        'urgent': 'high',
        'moderate': 'medium',
        'routine': 'low'
      };
      const mappedUrgency = urgencyMap[urgency] || 'medium';

      // Validate hospital exists
      const hospitals = await db.query(
        'SELECT id FROM hospital_profiles WHERE id = ?',
        [hospitalId]
      );

      if (hospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Hospital not found'
        });
      }

      // Get or create recipient profile
      let recipientProfile = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      let recipientId;
      if (recipientProfile.length === 0) {
        recipientId = uuidv4();
        // Create minimal recipient profile
        await db.query(
          `INSERT INTO donor_profiles (id, user_id, first_name, last_name, blood_type, date_of_birth, gender)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [recipientId, userId, contactPerson || 'Recipient', 'User', bloodType, '1990-01-01', 'other']
        );
      } else {
        recipientId = recipientProfile[0].id;
      }

      // Create request - using correct column names from database
      const requestId = uuidv4();
      await db.query(
        `INSERT INTO donation_requests (
          id, hospital_id, requester_id, patient_name, patient_age, patient_gender,
          blood_type_needed, units_needed, urgency_level, required_by,
          case_description, contact_person, contact_phone, status, is_public
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0)`,
        [
          requestId, hospitalId, recipientId, patientName, patientAge || 0, 'other',
          bloodType, unitsNeeded || 1, mappedUrgency, requiredBy,
          medicalReason, contactPerson, contactPhone
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Request sent to hospital successfully',
        data: { requestId }
      });

    } catch (error) {
      console.error('Create request error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create request'
      });
    }
  }

  // Get user's requests
  async getMyRequests(req, res) {
    try {
      const { userId } = req.user;

      const requests = await db.query(
        `SELECT dr.*, hp.hospital_name, hp.city as hospital_city,
          dp.first_name, dp.last_name,
          CASE 
            WHEN dr.assigned_donor_id IS NOT NULL THEN 'assigned'
            WHEN dr.is_public = 1 THEN 'public'
            ELSE dr.status
          END as display_status
        FROM donation_requests dr
        JOIN hospital_profiles hp ON dr.hospital_id = hp.id
        JOIN donor_profiles dp ON dr.requester_id = dp.id
        WHERE dp.user_id = ?
        ORDER BY dr.created_at DESC`,
        [userId]
      );

      res.json({
        success: true,
        requests
      });

    } catch (error) {
      console.error('Get my requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch requests'
      });
    }
  }
}

module.exports = new RecipientController();
