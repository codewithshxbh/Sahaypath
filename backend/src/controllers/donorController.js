const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

class DonorController {
  // Complete donor profile registration
  async createProfile(req, res) {
    try {
      const { userId } = req.user;
      const {
        firstName, lastName, dateOfBirth, gender, bloodType, weight,
        aadharNumber, address, city, district, state, pincode, latitude, longitude,
        maxTravelDistance, preferredTime, donationTypes, medicalConditions,
        currentMedications
      } = req.body;

      // Check if profile already exists
      const existing = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Donor profile already exists'
        });
      }

      // Create donor profile
      const profileId = uuidv4();
      await db.query(
        `INSERT INTO donor_profiles (
          id, user_id, first_name, last_name, date_of_birth, gender, blood_type,
          weight, aadhar_number, address, city, district, state, pincode, latitude, longitude,
          max_travel_distance, preferred_time, donation_types, medical_conditions,
          current_medications
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          profileId, userId, firstName, lastName, dateOfBirth, gender, bloodType,
          weight, aadharNumber, address, city, district, state, pincode, latitude, longitude,
          maxTravelDistance || 25, preferredTime, JSON.stringify(donationTypes),
          medicalConditions, currentMedications
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Donor profile created successfully',
        data: { profileId }
      });

    } catch (error) {
      console.error('Create donor profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while creating donor profile'
      });
    }
  }

  // Update donor profile (with upsert capability)
  async updateProfile(req, res) {
    try {
      const { userId } = req.user;
      const updates = req.body;
      
      console.log('Profile update request for user:', userId);
      console.log('Update data received:', JSON.stringify(updates, null, 2));

      // Check if profile exists
      const existing = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      const allowedFields = [
        'first_name', 'last_name', 'date_of_birth', 'gender', 'blood_type', 'weight', 
        'aadhar_number', 'address', 'city', 'district', 'state', 'pincode',
        'latitude', 'longitude', 'last_donation_date', 'total_donations',
        'max_travel_distance', 'preferred_time', 'donation_types',
        'medical_conditions', 'current_medications', 'availability_status',
        'emergency_contact'
      ];

      const updateFields = [];
      const values = [];

      // Validate ENUM values before processing
      if (updates.preferred_time !== undefined) {
        console.log('preferred_time value received:', updates.preferred_time, 'type:', typeof updates.preferred_time);
        
        // Convert empty string to null for database
        if (updates.preferred_time === '' || updates.preferred_time === null) {
          updates.preferred_time = null;
        } else {
          const validTimes = ['morning', 'afternoon', 'evening', 'anytime'];
          if (!validTimes.includes(updates.preferred_time)) {
            return res.status(400).json({
              success: false,
              message: `Invalid preferred_time value '${updates.preferred_time}'. Must be one of: ${validTimes.join(', ')}`
            });
          }
        }
      }
      
      if (updates.availability_status !== undefined) {
        if (updates.availability_status === '' || updates.availability_status === null) {
          updates.availability_status = 'available'; // Default value
        } else {
          const validStatuses = ['available', 'busy', 'unavailable'];
          if (!validStatuses.includes(updates.availability_status)) {
            return res.status(400).json({
              success: false,
              message: `Invalid availability_status value. Must be one of: ${validStatuses.join(', ')}`
            });
          }
        }
      }
      
      if (updates.gender !== undefined) {
        if (updates.gender === '' || updates.gender === null) {
          updates.gender = null;
        } else {
          const validGenders = ['male', 'female', 'other'];
          if (!validGenders.includes(updates.gender)) {
            return res.status(400).json({
              success: false,
              message: `Invalid gender value. Must be one of: ${validGenders.join(', ')}`
            });
          }
        }
      }

      // Format date fields for MySQL DATE columns (YYYY-MM-DD format)
      if (updates.date_of_birth !== undefined) {
        if (updates.date_of_birth === null || updates.date_of_birth === '') {
          updates.date_of_birth = null;
        } else {
          const date = new Date(updates.date_of_birth);
          if (isNaN(date.getTime()) || date.getFullYear() < 1900 || date.getFullYear() > new Date().getFullYear()) {
            console.log('Invalid date_of_birth detected:', updates.date_of_birth, 'Setting to null');
            updates.date_of_birth = null;
          } else {
            updates.date_of_birth = date.toISOString().split('T')[0]; // Convert to YYYY-MM-DD
          }
        }
      }
      
      if (updates.last_donation_date !== undefined) {
        if (updates.last_donation_date === null || updates.last_donation_date === '') {
          updates.last_donation_date = null;
        } else {
          const date = new Date(updates.last_donation_date);
          if (isNaN(date.getTime()) || date.getFullYear() < 1900 || date.getFullYear() > new Date().getFullYear()) {
            console.log('Invalid last_donation_date detected:', updates.last_donation_date, 'Setting to null');
            updates.last_donation_date = null;
          } else {
            updates.last_donation_date = date.toISOString().split('T')[0]; // Convert to YYYY-MM-DD
          }
        }
      }

      console.log('After date formatting:', {
        date_of_birth: updates.date_of_birth,
        last_donation_date: updates.last_donation_date
      });

      // Handle empty strings for text fields - convert to NULL for optional fields
      const textFields = ['medical_conditions', 'current_medications', 'address', 'emergency_contact', 'aadhar_number'];
      textFields.forEach(field => {
        if (updates[field] !== undefined && updates[field] === '') {
          updates[field] = null;
        }
      });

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

      if (existing.length > 0) {
        // Update existing profile
        values.push(userId);
        console.log('Executing UPDATE with fields:', updateFields);
        console.log('UPDATE values:', values);
        await db.query(
          `UPDATE donor_profiles SET ${updateFields.join(', ')} 
           WHERE user_id = ?`,
          values
        );
        console.log('UPDATE completed successfully');
      } else {
        // Create new profile with minimal required fields
        const profileId = uuidv4();
        const fieldNames = updateFields.map(field => field.split(' = ')[0]);
        fieldNames.unshift('id', 'user_id');
        values.unshift(profileId, userId);
        
        const placeholders = fieldNames.map(() => '?').join(', ');
        await db.query(
          `INSERT INTO donor_profiles (${fieldNames.join(', ')}) VALUES (${placeholders})`,
          values
        );
      }

      res.json({
        success: true,
        message: existing.length > 0 ? 'Donor profile updated successfully' : 'Donor profile created successfully'
      });

    } catch (error) {
      console.error('Update donor profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while updating donor profile'
      });
    }
  }

  // Get donor profile
  async getProfile(req, res) {
    try {
      const { userId } = req.user;

      const donors = await db.query(
        'SELECT * FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (donors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found'
        });
      }

      const donor = donors[0];
      
      console.log('Retrieved donor profile:', {
        id: donor.id,
        last_donation_date: donor.last_donation_date,
        date_of_birth: donor.date_of_birth
      });
      
      // Parse JSON fields
      if (donor.donation_types) {
        donor.donation_types = JSON.parse(donor.donation_types);
      }

      res.json({
        success: true,
        data: donor
      });

    } catch (error) {
      console.error('Get donor profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching donor profile'
      });
    }
  }

  // Find nearby donors
  async findNearbyDonors(req, res) {
    try {
      const { bloodType, latitude, longitude, radius = 25, urgency = 'moderate' } = req.query;

      if (!bloodType || !latitude || !longitude) {
        return res.status(400).json({
          success: false,
          message: 'Blood type, latitude, and longitude are required'
        });
      }

      // Blood compatibility matrix
      const bloodCompatibility = {
        'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
        'O+': ['O+', 'A+', 'B+', 'AB+'],
        'A-': ['A-', 'A+', 'AB-', 'AB+'],
        'A+': ['A+', 'AB+'],
        'B-': ['B-', 'B+', 'AB-', 'AB+'],
        'B+': ['B+', 'AB+'],
        'AB-': ['AB-', 'AB+'],
        'AB+': ['AB+']
      };

      const compatibleTypes = bloodCompatibility[bloodType] || [bloodType];
      const placeholders = compatibleTypes.map(() => '?').join(',');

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
        HAVING distance_km <= ?
        ORDER BY 
          CASE dp.blood_type WHEN ? THEN 1 ELSE 2 END,
          distance_km ASC,
          dp.total_donations DESC
        LIMIT 20
      `, [
        parseFloat(latitude), parseFloat(longitude), parseFloat(latitude),
        ...compatibleTypes,
        parseFloat(radius),
        bloodType
      ]);

      // Calculate match scores
      const donorsWithScores = donors.map(donor => {
        let matchScore = 0;

        // Blood type exact match bonus
        if (donor.blood_type === bloodType) matchScore += 30;
        else matchScore += 20;

        // Distance factor
        const distanceScore = Math.max(0, 25 - (donor.distance_km / parseFloat(radius)) * 25);
        matchScore += distanceScore;

        // Experience factor
        matchScore += Math.min(donor.total_donations * 1.5, 15);

        // Urgency and emergency contact
        if (urgency === 'critical' && donor.emergency_contact) matchScore += 25;
        else if (urgency === 'urgent') matchScore += 15;
        else matchScore += 10;

        // Availability time factor
        const currentHour = new Date().getHours();
        let timeScore = 2;
        if (donor.preferred_time === 'morning' && currentHour >= 6 && currentHour < 12) timeScore = 5;
        else if (donor.preferred_time === 'afternoon' && currentHour >= 12 && currentHour < 18) timeScore = 5;
        else if (donor.preferred_time === 'evening' && currentHour >= 18 && currentHour < 22) timeScore = 5;
        else if (donor.preferred_time === 'anytime') timeScore = 5;

        matchScore += timeScore;

        return {
          ...donor,
          match_score: Math.min(Math.round(matchScore), 100),
          donation_types: donor.donation_types ? JSON.parse(donor.donation_types) : []
        };
      });

      res.json({
        success: true,
        data: {
          donors: donorsWithScores,
          total: donorsWithScores.length,
          searchCriteria: {
            bloodType,
            location: { latitude: parseFloat(latitude), longitude: parseFloat(longitude) },
            radius: parseFloat(radius),
            urgency
          }
        }
      });

    } catch (error) {
      console.error('Find nearby donors error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while finding donors'
      });
    }
  }

  // Get donation history
  async getDonationHistory(req, res) {
    try {
      const { userId } = req.user;

      // First get donor profile
      const donors = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (donors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found'
        });
      }

      const donorId = donors[0].id;

      // Get donation history
      const history = await db.query(`
        SELECT 
          dh.*,
          hp.hospital_name,
          hp.city as hospital_city,
          dr.patient_name,
          dr.urgency
        FROM donation_history dh
        LEFT JOIN hospital_profiles hp ON dh.hospital_id = hp.id
        LEFT JOIN donation_requests dr ON dh.request_id = dr.id
        WHERE dh.donor_id = ?
        ORDER BY dh.donation_date DESC
        LIMIT 50
      `, [donorId]);

      res.json({
        success: true,
        data: {
          donations: history,
          totalDonations: history.length
        }
      });

    } catch (error) {
      console.error('Get donation history error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching donation history'
      });
    }
  }

  // Update availability status
  async updateAvailability(req, res) {
    try {
      const { userId } = req.user;
      const { status } = req.body;

      if (!['available', 'busy', 'unavailable'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid availability status'
        });
      }

      await db.query(
        'UPDATE donor_profiles SET availability_status = ? WHERE user_id = ?',
        [status, userId]
      );

      res.json({
        success: true,
        message: 'Availability status updated successfully'
      });

    } catch (error) {
      console.error('Update availability error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while updating availability'
      });
    }
  }

  // Get available donors for users needing help
  async getAvailableDonors(req, res) {
    try {
      const { location, radius = 50, blood_type } = req.query;

      let query = `
        SELECT 
          dp.id,
          dp.user_id,
          dp.blood_type,
          dp.city,
          dp.state,
          dp.availability_status,
          dp.last_donation_date,
          dp.total_donations,
          dp.latitude,
          dp.longitude,
          dp.preferred_time,
          dp.first_name,
          dp.last_name,
          dp.date_of_birth,
          dp.weight,
          dp.max_travel_distance,
          dp.emergency_contact,
          dp.medical_conditions,
          u.phone as contact_phone,
          u.email
        FROM donor_profiles dp
        JOIN users u ON dp.user_id = u.id
        WHERE u.is_active = 1
          AND dp.is_visible_in_list = 1
          AND dp.availability_status = 'available'
      `;

      const queryParams = [];

      if (blood_type) {
        query += ' AND dp.blood_type = ?';
        queryParams.push(blood_type);
      }

      if (location) {
        query += ' AND (dp.city LIKE ? OR dp.state LIKE ?)';
        queryParams.push(`%${location}%`, `%${location}%`);
      }

      query += ` ORDER BY 
        CASE dp.availability_status WHEN 'available' THEN 1 WHEN 'busy' THEN 2 ELSE 3 END,
        CASE WHEN dp.city = 'Greater Noida' THEN 1 WHEN dp.city LIKE '%Noida%' THEN 2 ELSE 3 END,
        dp.total_donations DESC,
        dp.city ASC`;
      query += ' LIMIT 20'; // Limit to 20 results

      const donors = await db.query(query, queryParams);

      res.json({
        success: true,
        data: {
          donors: donors.map(donor => {
            // Calculate distance (mock calculation for now - in production use actual coordinates)
            const distance_km = Math.random() * 50 + 1; // Random distance between 1-50 km
            
            return {
              id: donor.id,
              blood_type: donor.blood_type,
              city: donor.city,
              state: donor.state,
              location: donor.city + (donor.state ? `, ${donor.state}` : ''),
              availability_status: donor.availability_status,
              last_donation_date: donor.last_donation_date ? new Date(donor.last_donation_date).toISOString().split('T')[0] : null,
              total_donations: donor.total_donations || 0,
              distance_km: Math.round(distance_km * 10) / 10,
              preferred_time: donor.preferred_time || 'anytime',
              first_name: donor.first_name || 'Anonymous',
              last_name: donor.last_name || 'Donor',
              latitude: donor.latitude ? parseFloat(donor.latitude) : null,
              longitude: donor.longitude ? parseFloat(donor.longitude) : null,
              date_of_birth: donor.date_of_birth,
              weight: donor.weight ? parseFloat(donor.weight) : null,
              max_travel_distance: donor.max_travel_distance,
              emergency_contact: donor.emergency_contact,
              medical_conditions: donor.medical_conditions,
              contact_phone: donor.contact_phone,
              email: donor.email,
              can_contact: true
            };
          })
        }
      });

    } catch (error) {
      console.error('Get available donors error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching available donors'
      });
    }
  }

  // Get all donors for listings
  async getAllDonors(req, res) {
    try {
      const donors = await db.query(`
        SELECT 
          u.id,
          u.email,
          dp.first_name,
          dp.last_name,
          dp.blood_type,
          dp.city,
          dp.state,
          COALESCE(dp.availability_status, 'available') as availability_status,
          dp.last_donation_date,
          COALESCE(uv.verification_status, 'pending') as verification_status
        FROM users u
        INNER JOIN donor_profiles dp ON u.id = dp.user_id
        LEFT JOIN user_verifications uv ON u.id = uv.user_id AND uv.verification_type = 'aadhaar'
        WHERE u.user_type = 'user'
        ORDER BY dp.created_at DESC
      `);

      // Map the data to include is_available boolean
      const mappedDonors = donors.map(donor => ({
        ...donor,
        is_available: donor.availability_status === 'available',
        total_donations: 0 // Default value since we don't track this yet
      }));

      res.json({
        success: true,
        message: 'Donors retrieved successfully',
        data: mappedDonors
      });

    } catch (error) {
      console.error('Get all donors error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching donors'
      });
    }
  }

  // Update donor visibility in public list
  async updateDonorVisibility(req, res) {
    try {
      const { userId } = req.user;
      const { isVisible } = req.body;

      await db.query(
        'UPDATE donor_profiles SET is_visible_in_list = ? WHERE user_id = ?',
        [isVisible ? 1 : 0, userId]
      );

      res.json({
        success: true,
        message: `You are now ${isVisible ? 'visible' : 'hidden'} in the public donor list`
      });

    } catch (error) {
      console.error('Update donor visibility error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update visibility settings'
      });
    }
  }

  // Get public requests (donors can see these)
  async getPublicRequests(req, res) {
    try {
      const { userId } = req.user;

      // Get donor's location for proximity matching
      const donors = await db.query(
        'SELECT city, district, state, blood_type FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (donors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found'
        });
      }

      const donor = donors[0];

      // Get public requests that match donor's blood type and are nearby
      const requests = await db.query(
        `SELECT dr.*, hp.hospital_name, hp.city as hospital_city, hp.district as hospital_district, hp.state as hospital_state,
          hp.address as hospital_address, hp.contact_person_name, hp.phone as hospital_phone,
          CASE 
            WHEN hp.city = ? THEN 1
            WHEN hp.district = ? THEN 2
            WHEN hp.state = ? THEN 3
            ELSE 4
          END as proximity_score
        FROM donation_requests dr
        JOIN hospital_profiles hp ON dr.hospital_id = hp.id
        WHERE dr.is_public = 1
        AND dr.status = 'active'
        AND dr.blood_type_needed = ?
        AND dr.assigned_donor_id IS NULL
        AND dr.volunteer_donor_id IS NULL
        ORDER BY proximity_score ASC, 
          CASE dr.urgency_level
            WHEN 'critical' THEN 1
            WHEN 'high' THEN 2
            WHEN 'medium' THEN 3
            ELSE 4
          END,
          dr.created_at DESC`,
        [donor.city, donor.district, donor.state, donor.blood_type]
      );

      res.json({
        success: true,
        requests
      });

    } catch (error) {
      console.error('Get public requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch public requests'
      });
    }
  }

  // Volunteer for a public request
  async volunteerForRequest(req, res) {
    try {
      const { userId } = req.user;
      const { requestId, preferredDate, preferredTime, notes } = req.body;

      // Get donor profile
      const donors = await db.query(
        'SELECT id, blood_type FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (donors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found'
        });
      }

      const donorId = donors[0].id;

      // Verify request exists and is public
      const requests = await db.query(
        'SELECT * FROM donation_requests WHERE id = ? AND is_public = 1 AND status = \'active\'',
        [requestId]
      );

      if (requests.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Request not found or not available for volunteering'
        });
      }

      const request = requests[0];

      // Check blood type compatibility
      if (request.blood_type_needed !== donors[0].blood_type) {
        return res.status(400).json({
          success: false,
          message: 'Blood type mismatch'
        });
      }

      // Update request with volunteer
      await db.query(
        'UPDATE donation_requests SET volunteer_donor_id = ?, status = \'pending\' WHERE id = ?',
        [donorId, requestId]
      );

      res.json({
        success: true,
        message: 'Volunteered successfully! Hospital will review and schedule.'
      });

    } catch (error) {
      console.error('Volunteer for request error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to volunteer for request'
      });
    }
  }

  // Get donor's assigned and volunteered requests
  async getMyDonationRequests(req, res) {
    try {
      const { userId } = req.user;

      const donors = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (donors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found'
        });
      }

      const donorId = donors[0].id;

      // Get both assigned and volunteered requests
      const requests = await db.query(
        `SELECT dr.*, hp.hospital_name, hp.city as hospital_city, hp.address as hospital_address,
          hp.contact_person_name, hp.phone as hospital_phone,
          CASE 
            WHEN dr.assigned_donor_id = ? THEN 'assigned'
            WHEN dr.volunteer_donor_id = ? THEN 'volunteered'
          END as donation_type
        FROM donation_requests dr
        JOIN hospital_profiles hp ON dr.hospital_id = hp.id
        WHERE (dr.assigned_donor_id = ? OR dr.volunteer_donor_id = ?)
        ORDER BY dr.created_at DESC`,
        [donorId, donorId, donorId, donorId]
      );

      res.json({
        success: true,
        requests
      });

    } catch (error) {
      console.error('Get my donation requests error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch your donation requests'
      });
    }
  }

  // Get donor's scheduled appointments
  async getMyAppointments(req, res) {
    try {
      const { userId } = req.user;

      // Get donor profile ID
      const donors = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (donors.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found'
        });
      }

      const donorId = donors[0].id;

      // Get all appointments for this donor
      const appointments = await db.query(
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
          dr.case_description as medical_reason
        FROM appointments a
        JOIN hospital_profiles hp ON a.hospital_id = hp.id
        LEFT JOIN donation_requests dr ON a.donation_request_id = dr.id
        WHERE a.donor_id = ?
        ORDER BY a.appointment_date DESC, a.appointment_time DESC`,
        [donorId]
      );

      res.json({
        success: true,
        appointments
      });

    } catch (error) {
      console.error('Get donor appointments error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch appointments'
      });
    }
  }
}

module.exports = new DonorController();