const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

class RequestController {
  // Create donation request
  async createRequest(req, res) {
    try {
      const { userId } = req.user;
      const {
        patientName, patientId, bloodType, unitsNeeded, urgency,
        department, requestingDoctor, medicalReason, requiredBy
      } = req.body;

      // Get hospital profile
      const hospitals = await db.query(
        'SELECT id FROM hospital_profiles WHERE user_id = ?',
        [userId]
      );

      if (hospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Hospital profile not found'
        });
      }

      const hospitalId = hospitals[0].id;

      // Validate required by date
      const requiredByDate = new Date(requiredBy);
      const now = new Date();
      
      if (requiredByDate <= now) {
        return res.status(400).json({
          success: false,
          message: 'Required by date must be in the future'
        });
      }

      // Create request
      const requestId = uuidv4();
      await db.query(
        `INSERT INTO donation_requests (
          id, hospital_id, patient_name, patient_id, blood_type, units_needed,
          urgency, department, requesting_doctor, medical_reason, required_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          requestId, hospitalId, patientName, patientId, bloodType, unitsNeeded,
          urgency, department, requestingDoctor, medicalReason, requiredBy
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Donation request created successfully',
        data: { requestId }
      });

    } catch (error) {
      console.error('Create request error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while creating request'
      });
    }
  }

  // Get request details
  async getRequest(req, res) {
    try {
      const { requestId } = req.params;

      const requests = await db.query(
        `SELECT dr.*, hp.hospital_name, hp.city as hospital_city, hp.contact_person_name
         FROM donation_requests dr
         JOIN hospital_profiles hp ON dr.hospital_id = hp.id
         WHERE dr.id = ?`,
        [requestId]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donation request not found'
        });
      }

      // Get matches for this request
      const matches = await db.query(
        `SELECT dm.*, dp.first_name, dp.last_name, dp.phone, dp.city as donor_city
         FROM donation_matches dm
         JOIN donor_profiles dp ON dm.donor_id = dp.id
         WHERE dm.request_id = ?
         ORDER BY dm.match_score DESC`,
        [requestId]
      );

      res.json({
        success: true,
        data: {
          request: requests[0],
          matches
        }
      });

    } catch (error) {
      console.error('Get request error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching request'
      });
    }
  }

  // Update request
  async updateRequest(req, res) {
    try {
      const { requestId } = req.params;
      const { userId } = req.user;
      const updates = req.body;

      // Verify hospital ownership
      const requests = await db.query(
        `SELECT dr.id FROM donation_requests dr
         JOIN hospital_profiles hp ON dr.hospital_id = hp.id
         WHERE dr.id = ? AND hp.user_id = ?`,
        [requestId, userId]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found or access denied'
        });
      }

      // Build dynamic update query
      const allowedFields = [
        'patient_name', 'patient_id', 'units_needed', 'urgency',
        'department', 'requesting_doctor', 'medical_reason', 'required_by', 'status'
      ];

      const updateFields = [];
      const values = [];

      Object.keys(updates).forEach(key => {
        if (allowedFields.includes(key) && updates[key] !== undefined) {
          updateFields.push(`${key} = ?`);
          values.push(updates[key]);
        }
      });

      if (updateFields.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No valid fields to update'
        });
      }

      values.push(requestId);
      await db.query(
        `UPDATE donation_requests SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        values
      );

      res.json({
        success: true,
        message: 'Request updated successfully'
      });

    } catch (error) {
      console.error('Update request error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while updating request'
      });
    }
  }

  // Cancel/Delete request
  async deleteRequest(req, res) {
    try {
      const { requestId } = req.params;
      const { userId } = req.user;

      // Verify hospital ownership
      const requests = await db.query(
        `SELECT dr.id FROM donation_requests dr
         JOIN hospital_profiles hp ON dr.hospital_id = hp.id
         WHERE dr.id = ? AND hp.user_id = ?`,
        [requestId, userId]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found or access denied'
        });
      }

      // Update status to cancelled instead of deleting
      await db.query(
        'UPDATE donation_requests SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['cancelled', requestId]
      );

      res.json({
        success: true,
        message: 'Request cancelled successfully'
      });

    } catch (error) {
      console.error('Delete request error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while cancelling request'
      });
    }
  }

  // Find matching donors for a request
  async findMatches(req, res) {
    try {
      const { requestId } = req.params;
      const { userId } = req.user;

      // Verify hospital ownership and get request details
      const requests = await db.query(
        `SELECT dr.*, hp.latitude as hospital_lat, hp.longitude as hospital_lng
         FROM donation_requests dr
         JOIN hospital_profiles hp ON dr.hospital_id = hp.id
         WHERE dr.id = ? AND hp.user_id = ?`,
        [requestId, userId]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found or access denied'
        });
      }

      const request = requests[0];

      // Blood compatibility matrix
      const bloodCompatibility = {
        'O-': ['O-'],
        'O+': ['O-', 'O+'],
        'A-': ['O-', 'A-'],
        'A+': ['O-', 'O+', 'A-', 'A+'],
        'B-': ['O-', 'B-'],
        'B+': ['O-', 'O+', 'B-', 'B+'],
        'AB-': ['O-', 'A-', 'B-', 'AB-'],
        'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
      };

      const compatibleDonorTypes = bloodCompatibility[request.blood_type] || [request.blood_type];
      const placeholders = compatibleDonorTypes.map(() => '?').join(',');

      // Find compatible donors within reasonable distance
      const maxDistance = 50; // km
      const donors = await db.query(`
        SELECT 
          dp.*,
          u.email,
          u.phone,
          u.emergency_contact,
          (6371 * acos(cos(radians(?)) * cos(radians(dp.latitude)) * 
           cos(radians(dp.longitude) - radians(?)) + 
           sin(radians(?)) * sin(radians(dp.latitude)))) AS distance_km
        FROM donor_profiles dp
        JOIN users u ON dp.user_id = u.id
        WHERE dp.blood_type IN (${placeholders})
          AND dp.availability_status = 'available'
          AND u.is_active = true
          AND (dp.latitude IS NOT NULL AND dp.longitude IS NOT NULL)
          AND dp.max_travel_distance >= (6371 * acos(cos(radians(?)) * cos(radians(dp.latitude)) * 
               cos(radians(dp.longitude) - radians(?)) + 
               sin(radians(?)) * sin(radians(dp.latitude))))
        HAVING distance_km <= ?
        ORDER BY distance_km ASC, dp.total_donations DESC
        LIMIT 50
      `, [
        request.hospital_lat, request.hospital_lng, request.hospital_lat,
        ...compatibleDonorTypes,
        request.hospital_lat, request.hospital_lng, request.hospital_lat,
        maxDistance
      ]);

      // Calculate match scores and create matches
      const matches = [];
      
      for (const donor of donors) {
        let matchScore = 0;

        // Blood type exact match bonus
        if (donor.blood_type === request.blood_type) matchScore += 30;
        else matchScore += 20;

        // Distance factor
        const distanceScore = Math.max(0, 25 - (donor.distance_km / maxDistance) * 25);
        matchScore += distanceScore;

        // Urgency and emergency contact
        if (request.urgency === 'critical' && donor.emergency_contact) matchScore += 25;
        else if (request.urgency === 'urgent') matchScore += 15;
        else matchScore += 10;

        // Experience factor
        matchScore += Math.min(donor.total_donations * 1.5, 15);

        // Time preference factor
        const currentHour = new Date().getHours();
        let timeScore = 2;
        if (donor.preferred_time === 'morning' && currentHour >= 6 && currentHour < 12) timeScore = 5;
        else if (donor.preferred_time === 'afternoon' && currentHour >= 12 && currentHour < 18) timeScore = 5;
        else if (donor.preferred_time === 'evening' && currentHour >= 18 && currentHour < 22) timeScore = 5;
        else if (donor.preferred_time === 'anytime') timeScore = 5;

        matchScore += timeScore;

        const finalScore = Math.min(Math.round(matchScore), 100);

        // Estimate response time
        let estimatedResponseTime = 30; // base 30 minutes
        if (request.urgency === 'critical') estimatedResponseTime = 15 + donor.distance_km * 2;
        else if (request.urgency === 'urgent') estimatedResponseTime = 30 + donor.distance_km * 3;
        else estimatedResponseTime = 60 + donor.distance_km * 5;

        // Create match record
        const matchId = uuidv4();
        await db.query(
          `INSERT INTO donation_matches (
            id, request_id, donor_id, hospital_id, match_score, distance_km,
            compatibility_reason, estimated_response_time
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            matchId, requestId, donor.id, request.hospital_id, finalScore,
            donor.distance_km,
            donor.blood_type === request.blood_type ? 'Exact blood type match' : 'Compatible blood type',
            Math.round(estimatedResponseTime)
          ]
        );

        matches.push({
          matchId,
          donor: {
            id: donor.id,
            name: `${donor.first_name} ${donor.last_name}`,
            bloodType: donor.blood_type,
            city: donor.city,
            totalDonations: donor.total_donations,
            emergencyContact: donor.emergency_contact,
            phone: donor.phone
          },
          matchScore: finalScore,
          distance: Math.round(donor.distance_km * 10) / 10,
          compatibilityReason: donor.blood_type === request.blood_type ? 'Exact blood type match' : 'Compatible blood type',
          estimatedResponseTime: Math.round(estimatedResponseTime)
        });
      }

      // Sort by match score
      matches.sort((a, b) => b.matchScore - a.matchScore);

      res.json({
        success: true,
        data: {
          requestId,
          totalMatches: matches.length,
          matches: matches.slice(0, 20), // Return top 20 matches
          searchCriteria: {
            bloodType: request.blood_type,
            urgency: request.urgency,
            maxDistance
          }
        }
      });

    } catch (error) {
      console.error('Find matches error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while finding matches'
      });
    }
  }

  // Get nearby donation requests by blood type
  async getNearbyRequests(req, res) {
    try {
      const { bloodType } = req.query;

      if (!bloodType) {
        return res.status(400).json({
          success: false,
          message: 'Blood type is required'
        });
      }

      // Get active donation requests for the specified blood type
      const requests = await db.query(`
        SELECT 
          dr.id,
          dr.blood_type,
          dr.units_needed,
          dr.urgency,
          dr.description,
          dr.created_at,
          dr.required_by,
          hp.hospital_name,
          hp.address as hospital_address,
          hp.contact_phone
        FROM donation_requests dr
        JOIN hospital_profiles hp ON dr.hospital_id = hp.id
        WHERE dr.blood_type = ? 
        AND dr.status = 'active'
        AND dr.required_by > NOW()
        ORDER BY 
          CASE dr.urgency 
            WHEN 'critical' THEN 1 
            WHEN 'high' THEN 2 
            WHEN 'medium' THEN 3 
            WHEN 'low' THEN 4 
          END,
          dr.created_at DESC
        LIMIT 10
      `, [bloodType]);

      res.json({
        success: true,
        data: requests,
        total: requests.length
      });

    } catch (error) {
      console.error('Get nearby requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching nearby requests'
      });
    }
  }
}

module.exports = new RequestController();