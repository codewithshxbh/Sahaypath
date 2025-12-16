const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

class HospitalController {
  // Complete hospital profile registration
  async createProfile(req, res) {
    try {
      const { userId } = req.user;
      const {
        hospitalName, registrationId, contactPersonName, address, city, district, state,
        pincode, latitude, longitude, hospitalType, licenseNumber, departments,
        bedCapacity
      } = req.body;

      // Check if profile already exists
      const existing = await db.query(
        'SELECT id FROM hospital_profiles WHERE user_id = ?',
        [userId]
      );

      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Hospital profile already exists'
        });
      }

      // Check if registration ID already exists
      const existingReg = await db.query(
        'SELECT id FROM hospital_profiles WHERE registration_id = ?',
        [registrationId]
      );

      if (existingReg.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Hospital with this registration ID already exists'
        });
      }

      // Create hospital profile
      const profileId = uuidv4();
      await db.query(
        `INSERT INTO hospital_profiles (
          id, user_id, hospital_name, registration_id, contact_person_name,
          address, city, district, state, pincode, latitude, longitude, hospital_type,
          license_number, departments, bed_capacity
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          profileId, userId, hospitalName, registrationId, contactPersonName,
          address, city, district, state, pincode, latitude, longitude,
          hospitalType || 'private', licenseNumber,
          JSON.stringify(departments || []), bedCapacity
        ]
      );

      // Initialize blood inventory for the hospital (if table exists)
      try {
        const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
        const inventoryPromises = bloodTypes.map(bloodType => 
          db.query(
            `INSERT INTO blood_inventory (id, hospital_id, blood_type, current_units, minimum_threshold)
             VALUES (?, ?, ?, 0, 10)`,
            [uuidv4(), profileId, bloodType]
          )
        );
        await Promise.all(inventoryPromises);
      } catch (error) {
        console.log('Blood inventory table not available, skipping initialization');
      }

      res.status(201).json({
        success: true,
        message: 'Hospital profile created successfully',
        data: { profileId }
      });

    } catch (error) {
      console.error('Create hospital profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while creating hospital profile'
      });
    }
  }

  // Get hospital profile
  async getProfile(req, res) {
    try {
      const { userId } = req.user;

      const hospitals = await db.query(
        'SELECT * FROM hospital_profiles WHERE user_id = ?',
        [userId]
      );

      if (hospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Hospital profile not found'
        });
      }

      const hospital = hospitals[0];
      
      // Parse JSON fields
      if (hospital.departments) {
        hospital.departments = JSON.parse(hospital.departments);
      }

      res.json({
        success: true,
        data: hospital
      });

    } catch (error) {
      console.error('Get hospital profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching hospital profile'
      });
    }
  }

  // Update hospital profile
  async updateProfile(req, res) {
    try {
      const { userId } = req.user;
      const updates = req.body;

      console.log('Hospital profile update request for user:', userId);
      console.log('Update data received:', JSON.stringify(updates, null, 2));

      // Check if profile exists
      const existing = await db.query(
        'SELECT id FROM hospital_profiles WHERE user_id = ?',
        [userId]
      );

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Hospital profile not found. Please create a profile first.'
        });
      }

      const allowedFields = [
        'hospital_name', 'registration_number', 'license_number', 'address',
        'city', 'district', 'state', 'pincode', 'contact_person', 'contact_phone',
        'emergency_contact', 'departments', 'bed_capacity', 'blood_bank_license'
      ];

      const updateFields = [];
      const values = [];

      // Handle empty strings for text fields
      const textFields = ['blood_bank_license', 'emergency_contact'];
      textFields.forEach(field => {
        if (updates[field] !== undefined && updates[field] === '') {
          updates[field] = null;
        }
      });

      // Handle departments array
      if (updates.departments !== undefined) {
        if (Array.isArray(updates.departments)) {
          updates.departments = JSON.stringify(updates.departments);
        } else if (typeof updates.departments === 'string') {
          // Already a string, keep it as is
        }
      }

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

      values.push(userId);
      console.log('Executing UPDATE with fields:', updateFields);
      console.log('UPDATE values:', values);

      await db.query(
        `UPDATE hospital_profiles SET ${updateFields.join(', ')} WHERE user_id = ?`,
        values
      );

      console.log('UPDATE completed successfully');

      res.json({
        success: true,
        message: 'Hospital profile updated successfully'
      });

    } catch (error) {
      console.error('Update hospital profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while updating hospital profile'
      });
    }
  }

  // Get blood inventory
  async getInventory(req, res) {
    try {
      const { userId } = req.user;

      // Get hospital profile first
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

      // Get inventory (if table exists)
      let inventory = [];
      try {
        inventory = await db.query(
          `SELECT blood_type, current_units, minimum_threshold, expiry_date, last_updated,
                  CASE 
                    WHEN current_units < (minimum_threshold * 0.5) THEN 'critical'
                    WHEN current_units < minimum_threshold THEN 'low'
                    ELSE 'good'
                  END as status
           FROM blood_inventory 
           WHERE hospital_id = ?
           ORDER BY blood_type`,
          [hospitalId]
        );
      } catch (error) {
        console.log('Blood inventory table not available, returning empty inventory');
      }

      res.json({
        success: true,
        data: {
          inventory,
          summary: {
            totalTypes: inventory.length,
            criticalCount: inventory.filter(item => item.status === 'critical').length,
            lowCount: inventory.filter(item => item.status === 'low').length,
            goodCount: inventory.filter(item => item.status === 'good').length
          }
        }
      });

    } catch (error) {
      console.error('Get inventory error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching inventory'
      });
    }
  }

  // Update blood inventory
  async updateInventory(req, res) {
    try {
      const { userId } = req.user;
      const { bloodType, currentUnits, minimumThreshold, expiryDate } = req.body;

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

      // Update inventory
      const result = await db.query(
        `UPDATE blood_inventory 
         SET current_units = ?, minimum_threshold = ?, expiry_date = ?,
             last_updated = CURRENT_TIMESTAMP
         WHERE hospital_id = ? AND blood_type = ?`,
        [currentUnits, minimumThreshold, expiryDate, hospitalId, bloodType]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          message: 'Blood type inventory not found'
        });
      }

      res.json({
        success: true,
        message: 'Blood inventory updated successfully'
      });

    } catch (error) {
      console.error('Update inventory error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while updating inventory'
      });
    }
  }

  // Get hospital requests
  async getRequests(req, res) {
    try {
      const { userId } = req.user;
      const { status, urgency, page = 1, limit = 20 } = req.query;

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
      
      // Build query with filters
      let whereClause = 'WHERE dr.hospital_id = ?';
      let queryParams = [hospitalId];

      if (status) {
        whereClause += ' AND dr.status = ?';
        queryParams.push(status);
      }

      if (urgency) {
        whereClause += ' AND dr.urgency = ?';
        queryParams.push(urgency);
      }

      // Calculate offset
      const offset = (parseInt(page) - 1) * parseInt(limit);

      // Get requests with pagination
      const requests = await db.query(
        `SELECT dr.*, 
                COUNT(dm.id) as match_count,
                COUNT(CASE WHEN dm.status = 'confirmed' THEN 1 END) as confirmed_matches
         FROM donation_requests dr
         LEFT JOIN donation_matches dm ON dr.id = dm.request_id
         ${whereClause}
         GROUP BY dr.id
         ORDER BY 
           CASE dr.urgency 
             WHEN 'critical' THEN 1 
             WHEN 'urgent' THEN 2 
             WHEN 'moderate' THEN 3 
             ELSE 4 
           END,
           dr.created_at DESC
         LIMIT ? OFFSET ?`,
        [...queryParams, parseInt(limit), offset]
      );

      // Get total count for pagination
      const countResult = await db.query(
        `SELECT COUNT(*) as total FROM donation_requests dr ${whereClause}`,
        queryParams
      );

      const total = countResult[0].total;
      const totalPages = Math.ceil(total / parseInt(limit));

      res.json({
        success: true,
        data: {
          requests,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages,
            hasNext: parseInt(page) < totalPages,
            hasPrev: parseInt(page) > 1
          }
        }
      });

    } catch (error) {
      console.error('Get hospital requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching requests'
      });
    }
  }

  // Get hospital dashboard data
  async getDashboard(req, res) {
    try {
      const { userId } = req.user;

      // Get hospital profile
      const hospitals = await db.query(
        'SELECT id, hospital_name FROM hospital_profiles WHERE user_id = ?',
        [userId]
      );

      if (hospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Hospital profile not found'
        });
      }

      const hospitalId = hospitals[0].id;

      // Get dashboard statistics
      const [
        activeRequests,
        totalDonations,
        criticalInventory,
        recentRequests,
        inventoryStatus
      ] = await Promise.all([
        // Active requests count
        db.query(
          `SELECT COUNT(*) as count FROM donation_requests 
           WHERE hospital_id = ? AND status IN ('active', 'matched')`,
          [hospitalId]
        ),
        
        // Total donations this month
        db.query(
          `SELECT COUNT(*) as count FROM donation_history 
           WHERE hospital_id = ? AND donation_date >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH)`,
          [hospitalId]
        ),
        
        // Critical inventory items
        db.query(
          `SELECT COUNT(*) as count FROM blood_inventory 
           WHERE hospital_id = ? AND current_units < (minimum_threshold * 0.5)`,
          [hospitalId]
        ),
        
        // Recent requests
        db.query(
          `SELECT * FROM donation_requests 
           WHERE hospital_id = ? 
           ORDER BY created_at DESC 
           LIMIT 5`,
          [hospitalId]
        ),
        
        // Inventory status summary
        db.query(
          `SELECT 
             SUM(CASE WHEN current_units < (minimum_threshold * 0.5) THEN 1 ELSE 0 END) as critical,
             SUM(CASE WHEN current_units < minimum_threshold AND current_units >= (minimum_threshold * 0.5) THEN 1 ELSE 0 END) as low,
             SUM(CASE WHEN current_units >= minimum_threshold THEN 1 ELSE 0 END) as good
           FROM blood_inventory 
           WHERE hospital_id = ?`,
          [hospitalId]
        )
      ]);

      res.json({
        success: true,
        data: {
          hospital: hospitals[0],
          statistics: {
            activeRequests: activeRequests[0].count,
            monthlyDonations: totalDonations[0].count,
            criticalInventory: criticalInventory[0].count,
            inventoryStatus: inventoryStatus[0]
          },
          recentRequests: recentRequests
        }
      });

    } catch (error) {
      console.error('Get hospital dashboard error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching dashboard data'
      });
    }
  }

  // Get pending donation requests for hospital
  async getPendingRequests(req, res) {
    try {
      const { userId } = req.user;

      // Get hospital ID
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

      // Get active blood requests created by this hospital
      const pendingRequests = await db.query(
        `SELECT dr.*, 
                DATEDIFF(dr.required_by, NOW()) as days_remaining
         FROM donation_requests dr
         WHERE dr.hospital_id = ? 
           AND dr.status = 'active'
           AND dr.required_by > NOW()
         ORDER BY dr.urgency_level DESC, dr.required_by ASC`,
        [hospitalId]
      );

      res.json({
        success: true,
        data: pendingRequests
      });

    } catch (error) {
      console.error('Get pending requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching pending requests'
      });
    }
  }

  // Get accepted donation requests for hospital (visible to donors)
  async getAcceptedRequests(req, res) {
    try {
      const { userId } = req.user;

      // Get hospital ID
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

      // Get fulfilled requests by this hospital
      const acceptedRequests = await db.query(
        `SELECT dr.*, dr.updated_at as accepted_date
         FROM donation_requests dr
         WHERE dr.hospital_id = ? 
           AND dr.status = 'fulfilled'
         ORDER BY dr.updated_at DESC`,
        [hospitalId]
      );

      res.json({
        success: true,
        data: acceptedRequests
      });

    } catch (error) {
      console.error('Get accepted requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching accepted requests'
      });
    }
  }

  // Get needy requests for hospital assignment
  async getNeedyRequests(req, res) {
    try {
      const { userId } = req.user;

      // Get hospital location for nearby matching
      const hospitals = await db.query(
        'SELECT id, city, latitude, longitude FROM hospital_profiles WHERE user_id = ?',
        [userId]
      );

      if (hospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Hospital profile not found'
        });
      }

      const hospital = hospitals[0];

      // Get needy requests that need hospital assignment (same city or nearby)
      const needyRequests = await db.query(
        `SELECT nr.*, dp.first_name, dp.last_name, u.phone, dp.city as location
         FROM needy_requests nr
         JOIN donor_profiles dp ON nr.matched_donor_id = dp.user_id
         JOIN users u ON dp.user_id = u.id
         WHERE nr.status = 'matched' 
           AND nr.assigned_hospital_id IS NULL
           AND (dp.city = ? OR nr.preferred_location = ?)
         ORDER BY nr.created_at DESC`,
        [hospital.city, hospital.city]
      );

      res.json({
        success: true,
        data: needyRequests
      });

    } catch (error) {
      console.error('Get needy requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching needy requests'
      });
    }
  }

  // Get completed donation requests
  async getCompletedRequests(req, res) {
    try {
      const { userId } = req.user;

      // Get hospital ID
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

      // Get completed requests with donor information AND active public requests
      const completedRequests = await db.query(
        `SELECT 
          dr.*,
          dp.first_name as donor_first_name,
          dp.last_name as donor_last_name,
          u.phone as donor_phone,
          dm.completed_at,
          dm.scheduled_datetime
         FROM donation_requests dr
         LEFT JOIN donation_matches dm ON dr.id = dm.request_id AND dm.status = 'completed'
         LEFT JOIN donor_profiles dp ON dm.donor_id = dp.id
         LEFT JOIN users u ON dp.user_id = u.id
         WHERE dr.hospital_id = ? 
           AND (dr.status IN ('fulfilled', 'completed') OR (dr.status = 'active' AND dr.is_public = 1))
         ORDER BY 
           CASE WHEN dr.status = 'active' THEN 0 ELSE 1 END,
           dr.updated_at DESC
         LIMIT 50`,
        [hospitalId]
      );

      // Format the response
      const formatted = completedRequests.map(req => ({
        ...req,
        donor_name: req.donor_first_name ? `${req.donor_first_name} ${req.donor_last_name}` : null
      }));

      res.json({
        success: true,
        data: formatted
      });

    } catch (error) {
      console.error('Get completed requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching completed requests'
      });
    }
  }

  // Accept a donation request
  async acceptRequest(req, res) {
    try {
      const { requestId } = req.params;
      const { userId } = req.user;

      // Get hospital ID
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

      // Verify the request belongs to this hospital and is still active
      const requests = await db.query(
        'SELECT * FROM donation_requests WHERE id = ? AND hospital_id = ? AND status = ?',
        [requestId, hospitalId, 'active']
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found or already processed'
        });
      }

      // Update request status to fulfilled (accepted)
      await db.query(
        'UPDATE donation_requests SET status = ?, updated_at = NOW() WHERE id = ?',
        ['fulfilled', requestId]
      );

      res.json({
        success: true,
        message: 'Request accepted successfully'
      });

    } catch (error) {
      console.error('Accept request error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while accepting request'
      });
    }
  }

  // Reject a donation request
  async rejectRequest(req, res) {
    try {
      const { requestId } = req.params;
      const { userId } = req.user;

      // Get hospital ID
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

      // Verify the request belongs to this hospital and is still active
      const requests = await db.query(
        'SELECT * FROM donation_requests WHERE id = ? AND hospital_id = ? AND status = ?',
        [requestId, hospitalId, 'active']
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found or already processed'
        });
      }

      // Update request status to rejected
      await db.query(
        'UPDATE donation_requests SET status = ?, updated_at = NOW() WHERE id = ?',
        ['rejected', requestId]
      );

      res.json({
        success: true,
        message: 'Request rejected successfully'
      });

    } catch (error) {
      console.error('Reject request error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while rejecting request'
      });
    }
  }

  // Assign hospital for needy-donor match
  async assignHospital(req, res) {
    try {
      const { needyRequestId, donorId } = req.body;
      const { userId } = req.user;

      // Get hospital ID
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

      // Verify the needy request exists and needs assignment
      const needyRequests = await db.query(
        'SELECT * FROM needy_requests WHERE id = ? AND status = ? AND assigned_hospital_id IS NULL',
        [needyRequestId, 'matched']
      );

      if (needyRequests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Needy request not found or already assigned'
        });
      }

      // Assign hospital and schedule appointment
      await db.query(
        'UPDATE needy_requests SET assigned_hospital_id = ?, status = ?, updated_at = NOW() WHERE id = ?',
        [hospitalId, 'hospital_assigned', needyRequestId]
      );

      // Create appointment record
      const appointmentId = uuidv4();
      await db.query(
        `INSERT INTO appointments (id, needy_request_id, hospital_id, donor_id, status, created_at)
         VALUES (?, ?, ?, ?, 'scheduled', NOW())`,
        [appointmentId, needyRequestId, hospitalId, donorId]
      );

      res.json({
        success: true,
        message: 'Hospital assigned successfully',
        data: { appointmentId }
      });

    } catch (error) {
      console.error('Assign hospital error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while assigning hospital'
      });
    }
  }

  // Get all hospitals for listings
  async getAllHospitals(req, res) {
    try {
      const hospitals = await db.query(`
        SELECT 
          u.id,
          u.email,
          hp.hospital_name,
          hp.city,
          hp.state,
          hp.address,
          hp.contact_person_name,
          hp.hospital_type,
          hp.bed_capacity,
          COALESCE(uv.verification_status, 'pending') as verification_status
        FROM users u
        INNER JOIN hospital_profiles hp ON u.id = hp.user_id
        LEFT JOIN user_verifications uv ON u.id = uv.user_id AND uv.verification_type = 'hospital_license'
        WHERE u.user_type = 'hospital'
        ORDER BY hp.created_at DESC
      `);

      res.json({
        success: true,
        message: 'Hospitals retrieved successfully',
        data: hospitals
      });

    } catch (error) {
      console.error('Get all hospitals error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching hospitals'
      });
    }
  }

  // Get pending requests for hospital
  async getPendingRequests(req, res) {
    try {
      const { userId } = req.user;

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

      const requests = await db.query(
        `SELECT dr.*, 
          dp.first_name, dp.last_name, u.phone as requester_phone,
          u.email as requester_email
        FROM donation_requests dr
        LEFT JOIN donor_profiles dp ON dr.requester_id = dp.id
        LEFT JOIN users u ON dp.user_id = u.id
        WHERE dr.hospital_id = ? AND dr.status = 'active' AND dr.is_public = 0
        ORDER BY 
          CASE dr.urgency_level
            WHEN 'critical' THEN 1
            WHEN 'high' THEN 2
            WHEN 'medium' THEN 3
            ELSE 4
          END,
          dr.created_at ASC`,
        [hospitalId]
      );

      res.json({
        success: true,
        requests
      });

    } catch (error) {
      console.error('Get pending requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch pending requests'
      });
    }
  }

  // Get available donors for a request
  async getAvailableDonors(req, res) {
    try {
      const { userId } = req.user;
      const { requestId } = req.params;

      // Get hospital and request details
      const hospitals = await db.query(
        'SELECT hp.id, hp.city, hp.district, hp.state FROM hospital_profiles hp WHERE hp.user_id = ?',
        [userId]
      );

      if (hospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Hospital profile not found'
        });
      }

      const hospital = hospitals[0];

      const requests = await db.query(
        'SELECT * FROM donation_requests WHERE id = ? AND hospital_id = ?',
        [requestId, hospital.id]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found'
        });
      }

      const request = requests[0];

      // Find compatible donors
      const donors = await db.query(
        `SELECT dp.*, u.email, u.phone,
          CASE 
            WHEN dp.city = ? THEN 1
            WHEN dp.district = ? THEN 2
            WHEN dp.state = ? THEN 3
            ELSE 4
          END as proximity_score
        FROM donor_profiles dp
        JOIN users u ON dp.user_id = u.id
        WHERE dp.blood_type = ?
        AND dp.availability_status = 'available'
        AND u.is_active = 1
        ORDER BY proximity_score ASC, dp.total_donations DESC
        LIMIT 20`,
        [hospital.city, hospital.district, hospital.state, request.blood_type_needed]
      );

      res.json({
        success: true,
        donors,
        request: {
          id: request.id,
          bloodType: request.blood_type_needed,
          urgency: request.urgency_level
        }
      });

    } catch (error) {
      console.error('Get available donors error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch available donors'
      });
    }
  }

  // Assign donor to request
  async assignDonor(req, res) {
    try {
      const { userId } = req.user;
      const { requestId, donorId } = req.body;

      // Verify hospital owns this request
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

      const requests = await db.query(
        'SELECT * FROM donation_requests WHERE id = ? AND hospital_id = ?',
        [requestId, hospitalId]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found'
        });
      }

      // Assign donor
      await db.query(
        'UPDATE donation_requests SET assigned_donor_id = ? WHERE id = ?',
        [donorId, requestId]
      );

      res.json({
        success: true,
        message: 'Donor assigned successfully. Awaiting donor confirmation.'
      });

    } catch (error) {
      console.error('Assign donor error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to assign donor'
      });
    }
  }

  // Make request public
  async makeRequestPublic(req, res) {
    try {
      const { userId } = req.user;
      const { requestId } = req.body;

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

      await db.query(
        'UPDATE donation_requests SET is_public = 1, status = \'active\' WHERE id = ? AND hospital_id = ?',
        [requestId, hospitalId]
      );

      res.json({
        success: true,
        message: 'Request made public successfully. Donors can now volunteer.'
      });

    } catch (error) {
      console.error('Make request public error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to make request public'
      });
    }
  }

  // Schedule donation appointment after assigning donor
  async scheduleAppointment(req, res) {
    try {
      const { userId } = req.user;
      const { requestId, donorId, appointmentDate, appointmentTime, notes } = req.body;

      // Get hospital ID
      const hospitals = await db.query(
        'SELECT id, hospital_name, address FROM hospital_profiles WHERE user_id = ?',
        [userId]
      );

      if (hospitals.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Hospital profile not found'
        });
      }

      const hospital = hospitals[0];

      // Verify request belongs to hospital
      const requests = await db.query(
        'SELECT * FROM donation_requests WHERE id = ? AND hospital_id = ?',
        [requestId, hospital.id]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found'
        });
      }

      // Create appointment
      const appointmentId = require('crypto').randomUUID();
      await db.query(
        `INSERT INTO appointments (id, donation_request_id, hospital_id, donor_id, appointment_date, appointment_time, center_address, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?)`,
        [appointmentId, requestId, hospital.id, donorId, appointmentDate, appointmentTime, hospital.address, notes]
      );

      res.json({
        success: true,
        message: 'Appointment scheduled successfully. Donor and requester will be notified.',
        data: {
          appointmentId,
          appointmentDate,
          appointmentTime
        }
      });

    } catch (error) {
      console.error('Schedule appointment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to schedule appointment'
      });
    }
  }
}

module.exports = new HospitalController();