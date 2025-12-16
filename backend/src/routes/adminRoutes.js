const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../config/database');

// Admin middleware to check if user has admin privileges
const adminMiddleware = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  // Check if user is admin - use userType from JWT token
  if (req.user.userType !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin privileges required'
    });
  }

  next();
};

// Get admin dashboard statistics
router.get('/stats', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    console.log('📊 Getting admin dashboard stats');

    // Get total users count
    const totalUsersQuery = 'SELECT COUNT(*) as count FROM users';
    const totalUsers = await db.query(totalUsersQuery);

    // Get pending verifications count
    const pendingVerificationsQuery = 'SELECT COUNT(*) as count FROM user_verifications WHERE verification_status = ?';
    const pendingVerifications = await db.query(pendingVerificationsQuery, ['pending']);

    // Get verified users count
    const verifiedUsersQuery = `
      SELECT COUNT(DISTINCT user_id) as count 
      FROM user_verifications 
      WHERE verification_status = 'verified'
    `;
    const verifiedUsers = await db.query(verifiedUsersQuery);

    // Get total completed donations
    const totalDonationsQuery = `
      SELECT COUNT(*) as count 
      FROM donation_bookings 
      WHERE hospital_status = 'completed'
    `;
    const totalDonations = await db.query(totalDonationsQuery);

    res.json({
      success: true,
      data: {
        totalUsers: totalUsers[0]?.count || 0,
        pendingVerifications: pendingVerifications[0]?.count || 0,
        verifiedUsers: verifiedUsers[0]?.count || 0,
        totalDonations: totalDonations[0]?.count || 0
      }
    });
  } catch (error) {
    console.error('❌ Error getting admin stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get admin statistics'
    });
  }
});

// Get all verifications for admin review
router.get('/verifications', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;

    // Ensure limit and offset are valid numbers
    const limitNum = parseInt(limit) || 50;
    const offsetNum = parseInt(offset) || 0;

    let query;
    let params;
    
    if (status && status !== 'all') {
      query = `SELECT v.*, dp.first_name, dp.last_name, u.email as user_email, u.phone as user_phone, u.user_type as user_role FROM user_verifications v JOIN users u ON v.user_id = u.id LEFT JOIN donor_profiles dp ON u.id = dp.user_id WHERE v.verification_status = ? ORDER BY v.created_at DESC LIMIT ? OFFSET ?`;
      params = [status, limitNum, offsetNum];
    } else {
      query = `SELECT v.*, dp.first_name, dp.last_name, u.email as user_email, u.phone as user_phone, u.user_type as user_role FROM user_verifications v JOIN users u ON v.user_id = u.id LEFT JOIN donor_profiles dp ON u.id = dp.user_id ORDER BY v.created_at DESC LIMIT ? OFFSET ?`;
      params = [limitNum, offsetNum];
    }

    console.log('🔍 Getting verifications for admin:', { status, limit: limitNum, offset: offsetNum });
    console.log('📋 Query params:', params);
    
    const verifications = await db.queryRaw(query, params);
    
    // Add user_name field by combining first_name and last_name
    const enrichedVerifications = verifications.map(v => ({
      ...v,
      user_name: `${v.first_name || ''} ${v.last_name || ''}`.trim() || 'N/A'
    }));

    res.json({
      success: true,
      data: enrichedVerifications
    });
  } catch (error) {
    console.error('❌ Error getting verifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get verifications'
    });
  }
});

// Update verification status (approve/reject)
router.put('/verifications/:id/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body;

    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be "verified" or "rejected"'
      });
    }

    if (status === 'rejected' && !rejectionReason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required when rejecting'
      });
    }

    const updateQuery = `
      UPDATE user_verifications 
      SET 
        verification_status = ?,
        verified_by = ?,
        verified_at = NOW(),
        rejection_reason = ?
      WHERE id = ?
    `;

    await db.query(updateQuery, [
      status,
      req.user.userId,
      status === 'rejected' ? rejectionReason : null,
      id
    ]);

    console.log(`✅ Verification ${id} ${status} by admin ${req.user.userId}`);

    res.json({
      success: true,
      message: `Verification ${status} successfully`
    });
  } catch (error) {
    console.error('❌ Error updating verification status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update verification status'
    });
  }
});

// Get all users for admin management
router.get('/users', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { role, status, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT 
        u.*,
        COALESCE(v.verification_status, 'unverified') as verification_status,
        u.created_at as joined_at,
        u.updated_at as last_login
      FROM users u
      LEFT JOIN (
        SELECT 
          user_id,
          CASE 
            WHEN COUNT(CASE WHEN verification_status = 'verified' THEN 1 END) > 0 THEN 'verified'
            WHEN COUNT(CASE WHEN verification_status = 'pending' THEN 1 END) > 0 THEN 'pending'
            ELSE 'unverified'
          END as verification_status
        FROM user_verifications
        GROUP BY user_id
      ) v ON u.id = v.user_id
    `;
    
    const params = [];
    const conditions = [];
    
    if (role && role !== 'all') {
      conditions.push('u.user_type = ?');
      params.push(role);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    console.log('👥 Getting users for admin:', { role, status, limit, offset });
    const users = await db.queryRaw(query, params);

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('❌ Error getting users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get users'
    });
  }
});

// Get verification document details
router.get('/verifications/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT 
        v.*,
        CONCAT(IFNULL(dp.first_name, ''), ' ', IFNULL(dp.last_name, '')) as user_name,
        u.email as user_email,
        u.phone as user_phone,
        u.user_type as user_role
      FROM user_verifications v
      JOIN users u ON v.user_id = u.id
      LEFT JOIN donor_profiles dp ON u.id = dp.user_id
      WHERE v.id = ?
    `;

    const verification = await db.query(query, [id]);

    if (verification.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Verification not found'
      });
    }

    res.json({
      success: true,
      data: verification[0]
    });
  } catch (error) {
    console.error('❌ Error getting verification details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get verification details'
    });
  }
});

// Send message to user (placeholder for future implementation)
router.post('/users/:userId/message', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const { message, subject } = req.body;

    // TODO: Implement email/notification service
    console.log(`📧 Admin message to user ${userId}:`, { subject, message });

    res.json({
      success: true,
      message: 'Message sent successfully'
    });
  } catch (error) {
    console.error('❌ Error sending message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message'
    });
  }
});

// Suspend/unsuspend user
router.put('/users/:userId/status', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    // Add is_active column to users table if it doesn't exist
    const updateQuery = 'UPDATE users SET is_active = ? WHERE id = ?';
    await db.query(updateQuery, [isActive, userId]);

    console.log(`${isActive ? '✅ Activated' : '🚫 Suspended'} user ${userId}`);

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'suspended'} successfully`
    });
  } catch (error) {
    console.error('❌ Error updating user status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user status'
    });
  }
});

module.exports = router;