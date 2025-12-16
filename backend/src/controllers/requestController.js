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
          id, hospital_id, patient_name, patient_age, patient_gender, blood_type_needed, units_needed,
          urgency_level, case_description, contact_person, contact_phone, required_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          requestId, hospitalId, patientName, 25, 'unknown', bloodType, unitsNeeded,
          urgency, medicalReason, requestingDoctor, '9999999999', requiredBy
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
        'patient_name', 'patient_age', 'patient_gender', 'units_needed', 'urgency_level',
        'case_description', 'contact_person', 'contact_phone', 'required_by', 'status'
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
          dr.patient_name,
          dr.blood_type_needed as blood_type,
          dr.units_needed,
          dr.urgency_level as urgency,
          dr.case_description as medical_reason,
          dr.contact_person as doctor_name,
          dr.created_at,
          dr.required_by,
          hp.hospital_name,
          hp.address as hospital_address,
          hp.city as hospital_city,
          hp.contact_person_name
        FROM donation_requests dr
        JOIN hospital_profiles hp ON dr.hospital_id = hp.id
        WHERE dr.blood_type_needed = ?
        AND dr.status = 'active'
        AND dr.required_by > NOW()
        ORDER BY 
          dr.required_by ASC,
          CASE dr.urgency_level WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
          hp.hospital_name ASC,
          dr.created_at DESC
        LIMIT 20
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

  // Create donation request from donor (sent to hospital for approval)
  async createDonorRequest(req, res) {
    try {
      const { userId } = req.user;
      const {
        bloodType, unitsNeeded, urgencyLevel, medicalReason, 
        preferredLocation, donorPhone, patientAge
      } = req.body;

      // Get donor profile
      const donors = await db.query(
        'SELECT id, city, state FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (donors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found'
        });
      }

      const donor = donors[0];

      // Find nearest hospital in preferred location
      const hospitals = await db.query(
        'SELECT id FROM hospital_profiles WHERE city LIKE ? ORDER BY id LIMIT 1',
        [`%${preferredLocation}%`]
      );

      if (hospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No hospitals found in the preferred location'
        });
      }

      const preferredHospitalId = hospitals[0].id;

      // Create donation request (goes to hospital for approval)
      const requestId = uuidv4();
      await db.query(
        `INSERT INTO donation_requests (
          id, hospital_id, requester_id, patient_name, patient_age, patient_gender, blood_type_needed, 
          units_needed, urgency_level, case_description, contact_person, contact_phone, required_by, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          requestId, preferredHospitalId, donor.id, 'Anonymous Patient', 25, 'unknown',
          bloodType, unitsNeeded, urgencyLevel, medicalReason, 'Self-request', '9999999999',
          new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
          'active'
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Donation request submitted to hospital for approval. You will be notified within 5 days.',
        data: { requestId }
      });

    } catch (error) {
      console.error('Create donor request error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while creating donation request'
      });
    }
  }

  // Get all donation requests (for public viewing)
  async getDonationRequests(req, res) {
    try {
      const requests = await db.query(`
        SELECT 
          dr.id,
          dr.patient_name,
          dr.blood_type_needed as blood_type,
          dr.units_needed,
          dr.urgency_level as urgency,
          dr.case_description as medical_reason,
          dr.contact_person as doctor_name,
          dr.created_at,
          dr.required_by,
          dr.status,
          hp.hospital_name,
          hp.address as hospital_address,
          hp.city as hospital_city,
          hp.contact_person_name
        FROM donation_requests dr
        JOIN hospital_profiles hp ON dr.hospital_id = hp.id
        WHERE dr.required_by > NOW()
        ORDER BY 
          dr.required_by ASC,
          CASE dr.urgency_level WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
          hp.hospital_name ASC,
          hp.city ASC,
          dr.created_at DESC
        LIMIT 50
      `);

      res.json({
        success: true,
        data: requests,
        total: requests.length
      });

    } catch (error) {
      console.error('Get donation requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching donation requests'
      });
    }
  }

  // Get user's appointments as a requester
  async getMyAppointments(req, res) {
    try {
      const { userId } = req.user;
      console.log('🔍 getMyAppointments called for userId:', userId);

      // Get donor profile for this user
      const donorProfiles = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      let appointments = [];

      if (donorProfiles.length > 0) {
        const donorProfileId = donorProfiles[0].id;
        console.log('👤 Donor profile found:', donorProfileId);

        // First, check how many appointments exist in total
        const allAppointments = await db.query('SELECT COUNT(*) as count FROM appointments');
        console.log('📊 Total appointments in database:', allAppointments[0].count);

        // Check appointments with this donor_id
        const appointmentsForDonor = await db.query(
          'SELECT COUNT(*) as count FROM appointments WHERE donor_id = ?',
          [donorProfileId]
        );
        console.log('🎯 Appointments for this donor_id:', appointmentsForDonor[0].count);

        // Check requests created by this user
        const requestsByUser = await db.query(
          'SELECT id, patient_name, blood_type_needed FROM donation_requests WHERE requester_id = ?',
          [donorProfileId]
        );
        console.log('📝 Requests by this user:', requestsByUser.length, requestsByUser);

        // Get all appointments for:
        // 1. Requests created by this user (as requester)
        // 2. Appointments where this user is the donor
        appointments = await db.query(
          `SELECT 
            a.*,
            hp.hospital_name,
            hp.address as hospital_address,
            hp.city as hospital_city,
            hp.contact_person_name,
            hp.emergency_contact as hospital_phone,
            dr.patient_name,
            dr.blood_type_needed as blood_type,
            dr.units_needed,
            dr.urgency_level as urgency,
            dr.case_description as medical_reason,
            dp.first_name as donor_first_name,
            dp.last_name as donor_last_name,
            u.phone as donor_phone
          FROM appointments a
          JOIN hospital_profiles hp ON a.hospital_id = hp.id
          LEFT JOIN donation_requests dr ON a.donation_request_id = dr.id
          LEFT JOIN donor_profiles dp ON a.donor_id = dp.id
          LEFT JOIN users u ON dp.user_id = u.id
          WHERE a.donation_request_id IN (
            SELECT id FROM donation_requests WHERE requester_id = ?
          )
          OR a.donor_id = ?
          ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
          [donorProfileId, donorProfileId]
        );
        
        console.log(`📅 Found ${appointments.length} appointments for user ${userId} (donor profile: ${donorProfileId})`);
        if (appointments.length > 0) {
          console.log('📋 Sample appointment:', {
            id: appointments[0].id,
            date: appointments[0].appointment_date,
            time: appointments[0].appointment_time,
            status: appointments[0].status,
            hospital: appointments[0].hospital_name,
            donation_request_id: appointments[0].donation_request_id,
            donor_id: appointments[0].donor_id
          });
        }
      } else {
        console.log('❌ No donor profile found for user:', userId);
      }

      res.json({
        success: true,
        appointments
      });

    } catch (error) {
      console.error('Get requester appointments error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch appointments'
      });
    }
  }

  // Get user's own donation requests (as a requester/recipient)
  async getMyRequests(req, res) {
    try {
      const { userId } = req.user;
      console.log('📋 getMyRequests called for userId:', userId);

      // Get donor profile ID for this user
      const donorProfile = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      console.log('👤 Donor profile found:', donorProfile.length > 0 ? donorProfile[0].id : 'none');

      if (donorProfile.length === 0) {
        console.log('⚠️ No donor profile found, returning empty array');
        return res.json([]);
      }

      const donorProfileId = donorProfile[0].id;

      // Get all donation requests created by this user
      const requests = await db.query(
        `SELECT 
          dr.*,
          hp.hospital_name,
          hp.city as hospital_city,
          hp.address as hospital_address,
          dp.first_name as donor_first_name,
          dp.last_name as donor_last_name
        FROM donation_requests dr
        JOIN hospital_profiles hp ON dr.hospital_id = hp.id
        LEFT JOIN donor_profiles dp ON (dr.assigned_donor_id = dp.id OR dr.volunteer_donor_id = dp.id)
        WHERE dr.requester_id = ?
        ORDER BY dr.created_at DESC`,
        [donorProfileId]
      );

      console.log('✅ Found', requests.length, 'requests for requester_id:', donorProfileId);
      res.json(requests);

    } catch (error) {
      console.error('Get my requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch your requests'
      });
    }
  }
}

module.exports = new RequestController();