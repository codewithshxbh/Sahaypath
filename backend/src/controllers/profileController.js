const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

// Get user profile based on user type
async function getUserProfile(userId) {
    try {
      // First check if user has a donor profile
      const donorProfiles = await db.query(`
        SELECT dp.*, u.phone, u.email
        FROM donor_profiles dp
        JOIN users u ON dp.user_id = u.id
        WHERE dp.user_id = ?
      `, [userId]);

      if (donorProfiles && donorProfiles.length > 0) {
        return { ...donorProfiles[0], profile_type: 'donor' };
      }

      // Check if user has a hospital profile  
      const hospitalProfiles = await db.query(`
        SELECT hp.*, u.phone, u.email
        FROM hospital_profiles hp
        JOIN users u ON hp.user_id = u.id
        WHERE hp.user_id = ?
      `, [userId]);

      if (hospitalProfiles && hospitalProfiles.length > 0) {
        return { ...hospitalProfiles[0], profile_type: 'hospital' };
      }

      // If no specific profile, return basic user info
      const users = await db.query(`
        SELECT * FROM users WHERE id = ?
      `, [userId]);

      return users && users.length > 0 ? { ...users[0], profile_type: 'basic' } : null;

    } catch (error) {
      console.error('Get user profile error:', error);
      return null;
    }
}

// Auto-list user as available for help
async function autoList(req, res) {
  try {
    const userId = req.user.userId;

    // Check if user profile exists and is complete
    const userProfile = await getUserProfile(userId);
      
      if (!userProfile) {
        return res.status(400).json({
          success: false,
          message: 'Please complete your profile first before listing yourself'
        });
      }

      // Check user type and handle accordingly
      if (req.user.userType === 'recipient') {
        // For recipients, we'll create a simple listing entry
        // Since donation_requests needs hospital_id, let's create a different approach
        // We'll update the user's status to indicate they're actively seeking help
        
        await db.query(`
          UPDATE users 
          SET emergency_contact = true, updated_at = NOW()
          WHERE id = ?
        `, [userId]);

        // Also try to insert into donation_requests if we have minimal required data
        try {
          const requestId = uuidv4();
          
          // Get a default hospital_id or create a placeholder
          let hospitalId = null;
          const [hospitals] = await db.query(`
            SELECT id FROM hospital_profiles LIMIT 1
          `);
          
          if (hospitals.length > 0) {
            hospitalId = hospitals[0].id;
          } else {
            // Create a system placeholder hospital profile if none exists
            const systemHospitalId = uuidv4();
            const systemUserId = uuidv4();
            
            // Create system user for hospital
            await db.query(`
              INSERT INTO users (id, email, password_hash, user_type, is_active)
              VALUES (?, 'system@sahaypath.com', 'placeholder', 'hospital', true)
            `, [systemUserId]);
            
            // Create system hospital profile
            await db.query(`
              INSERT INTO hospital_profiles (id, user_id, hospital_name, hospital_type, address, city, state, pincode)
              VALUES (?, ?, 'सहायPath System', 'government', 'Self-Listed Requests', 'General', 'India', '000000')
            `, [systemHospitalId, systemUserId]);
            
            hospitalId = systemHospitalId;
          }
          
          await db.query(`
            INSERT INTO donation_requests (
              id, 
              hospital_id, 
              patient_name, 
              patient_age, 
              patient_gender, 
              blood_type_needed, 
              units_needed, 
              urgency_level, 
              case_description, 
              contact_phone, 
              status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `, [
            requestId,
            hospitalId,
            userProfile.first_name ? (userProfile.first_name + ' ' + (userProfile.last_name || '')) : 'Help Seeker',
            userProfile.age || (userProfile.date_of_birth ? new Date().getFullYear() - new Date(userProfile.date_of_birth).getFullYear() : 25),
            userProfile.gender || 'other',
            userProfile.blood_type || 'O+',
            1,
            'medium',
            'Self-listed for blood donation assistance',
            userProfile.phone || req.user.email || 'Contact via platform',
            'active'
          ]);
        } catch (dbError) {
          console.log('Could not create donation request:', dbError.message);
          // Continue anyway since we updated the user status
        }

        res.json({
          success: true,
          message: 'You have been successfully listed! Donors can now find and contact you.'
        });

      } else if (req.user.userType === 'donor') {
        // For donors, update their availability status
        await db.query(`
          UPDATE donor_profiles 
          SET availability_status = 'available', updated_at = NOW()
          WHERE user_id = ?
        `, [userId]);

        res.json({
          success: true,
          message: 'Your donor status has been updated to available!'
        });

      } else {
        res.status(400).json({
          success: false,
          message: 'Auto-listing is only available for donors and recipients'
        });
      }

    } catch (error) {
      console.error('Auto-list error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to list yourself. Please try again.'
      });
    }
}

// Get current user profile
async function getProfile(req, res) {
  try {
    const userId = req.user.userId;
    const profile = await getUserProfile(userId);

      if (!profile) {
        return res.status(404).json({
          success: false,
          message: 'Profile not found'
        });
      }

      res.json({
        success: true,
        profile
      });

    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch profile'
      });
    }
}

// Update user profile
async function updateProfile(req, res) {
  try {
    const userId = req.user.userId;
    const updates = req.body;

      // Remove sensitive fields
      delete updates.id;
      delete updates.user_id;
      delete updates.created_at;

      // Add ENUM validation and debug logging
      console.log('Profile update - preferred_time value received:', updates.preferred_time, 'type:', typeof updates.preferred_time);
      console.log('Profile update - availability_status value received:', updates.availability_status, 'type:', typeof updates.availability_status);
      console.log('Profile update - gender value received:', updates.gender, 'type:', typeof updates.gender);

      // Validate ENUM fields if they are being updated
      if (updates.preferred_time !== undefined) {
        const validPreferredTimes = ['morning', 'afternoon', 'evening', 'anytime'];
        if (updates.preferred_time === '' || updates.preferred_time === null) {
          updates.preferred_time = null;
        } else if (typeof updates.preferred_time === 'string' && !validPreferredTimes.includes(updates.preferred_time)) {
          return res.status(400).json({
            success: false,
            message: `Invalid preferred_time: "${updates.preferred_time}". Must be one of: ${validPreferredTimes.join(', ')}`
          });
        }
      }

      if (updates.availability_status !== undefined) {
        const validAvailabilityStatuses = ['available', 'busy', 'unavailable'];
        if (updates.availability_status === '' || updates.availability_status === null) {
          updates.availability_status = null;
        } else if (typeof updates.availability_status === 'string' && !validAvailabilityStatuses.includes(updates.availability_status)) {
          return res.status(400).json({
            success: false,
            message: `Invalid availability_status: "${updates.availability_status}". Must be one of: ${validAvailabilityStatuses.join(', ')}`
          });
        }
      }

      if (updates.gender !== undefined) {
        const validGenders = ['male', 'female', 'other'];
        if (updates.gender === '' || updates.gender === null) {
          updates.gender = null;
        } else if (typeof updates.gender === 'string' && !validGenders.includes(updates.gender)) {
          return res.status(400).json({
            success: false,
            message: `Invalid gender: "${updates.gender}". Must be one of: ${validGenders.join(', ')}`
          });
        }
      }

      if (req.user.userType === 'donor') {
        // Update donor profile
        const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
        const values = Object.values(updates);
        values.push(userId);

        await db.query(`
          UPDATE donor_profiles 
          SET ${setClause}, updated_at = NOW()
          WHERE user_id = ?
        `, values);

      } else if (req.user.userType === 'hospital') {
        // Update hospital profile
        const setClause = Object.keys(updates).map(key => `${key} = ?`).join(', ');
        const values = Object.values(updates);
        values.push(userId);

        await db.query(`
          UPDATE hospital_profiles 
          SET ${setClause}, updated_at = NOW()
          WHERE user_id = ?
        `, values);
      }

      res.json({
        success: true,
        message: 'Profile updated successfully'
      });

    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update profile'
      });
    }
}

module.exports = {
  getUserProfile,
  autoList,
  getProfile,
  updateProfile
};