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
        return { ...donorProfiles[0], profile_type: 'user' };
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

// Update user availability status
async function updateAvailability(req, res) {
  try {
    const userId = req.user.userId;
    const { status } = req.body;

    // Validate status
    const validStatuses = ['available', 'busy', 'unavailable'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    // Get user's role
    const users = await db.query(
      'SELECT user_type FROM users WHERE id = ?',
      [userId]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const userType = users[0].user_type;

    // Only users (not hospitals) can update availability
    if (userType === 'user') {
      // Check if donor profile exists
      const donorExists = await db.query(
        'SELECT id FROM donor_profiles WHERE user_id = ?',
        [userId]
      );

      if (donorExists.length > 0) {
        // Update availability status
        await db.query(
          'UPDATE donor_profiles SET availability_status = ? WHERE user_id = ?',
          [status, userId]
        );

        return res.json({
          success: true,
          message: `Your availability status has been updated to ${status}!`
        });
      } else {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found. Please complete your profile first.'
        });
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'Availability management is only available for users'
      });
    }

  } catch (error) {
    console.error('Update availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error while updating availability'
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

      if (req.user.userType === 'user') {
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
  updateAvailability,
  getProfile,
  updateProfile
};