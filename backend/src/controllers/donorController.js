const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

class DonorController {
  // Complete donor profile registration
  async createProfile(req, res) {
    try {
      const { userId } = req.user;
      const {
        firstName, lastName, dateOfBirth, gender, bloodType, weight,
        aadharNumber, address, city, state, pincode, latitude, longitude,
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
          weight, aadhar_number, address, city, state, pincode, latitude, longitude,
          max_travel_distance, preferred_time, donation_types, medical_conditions,
          current_medications
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          profileId, userId, firstName, lastName, dateOfBirth, gender, bloodType,
          weight, aadharNumber, address, city, state, pincode, latitude, longitude,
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
        'aadhar_number', 'address', 'city', 'state', 'pincode',
        'latitude', 'longitude', 'last_donation_date', 'total_donations',
        'max_travel_distance', 'preferred_time', 'donation_types',
        'medical_conditions', 'current_medications', 'availability_status'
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
}

module.exports = new DonorController();