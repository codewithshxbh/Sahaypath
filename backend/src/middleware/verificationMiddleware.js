const db = require('../config/database');

class VerificationMiddleware {
  // Check if user is verified for donor/needy actions
  static async requireVerifiedUser(req, res, next) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const [verifications] = await db.query(
        `SELECT verification_status 
         FROM user_verifications 
         WHERE user_id = ? AND verification_type = 'aadhaar' AND verification_status = 'verified'
         LIMIT 1`,
        [req.user.id]
      );

      if (verifications.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'User verification required. Please complete Aadhaar verification to access this feature.',
          requiresVerification: true
        });
      }

      next();
    } catch (error) {
      console.error('Verification check error:', error);
      res.status(500).json({
        success: false,
        message: 'Verification check failed'
      });
    }
  }

  // Check if hospital is verified
  static async requireVerifiedHospital(req, res, next) {
    try {
      if (!req.user || req.user.user_type !== 'hospital') {
        return res.status(403).json({
          success: false,
          message: 'Hospital access required'
        });
      }

      const [verifications] = await db.query(
        `SELECT verification_status 
         FROM user_verifications 
         WHERE user_id = ? AND verification_type = 'hospital_license' AND verification_status = 'verified'
         LIMIT 1`,
        [req.user.id]
      );

      if (verifications.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Hospital verification required. Please complete license verification to access this feature.',
          requiresVerification: true
        });
      }

      next();
    } catch (error) {
      console.error('Hospital verification check error:', error);
      res.status(500).json({
        success: false,
        message: 'Hospital verification check failed'
      });
    }
  }

  // Get user verification status
  static async getUserVerificationStatus(userId) {
    try {
      const [verifications] = await db.query(
        `SELECT verification_type, verification_status, verified_at, rejection_reason
         FROM user_verifications 
         WHERE user_id = ?
         ORDER BY created_at DESC`,
        [userId]
      );

      const status = {
        isUserVerified: false,
        isHospitalVerified: false,
        verifications: {}
      };

      verifications.forEach(v => {
        status.verifications[v.verification_type] = {
          status: v.verification_status,
          verifiedAt: v.verified_at,
          rejectionReason: v.rejection_reason
        };

        if (v.verification_type === 'aadhaar' && v.verification_status === 'verified') {
          status.isUserVerified = true;
        }
        if (v.verification_type === 'hospital_license' && v.verification_status === 'verified') {
          status.isHospitalVerified = true;
        }
      });

      return status;
    } catch (error) {
      console.error('Get verification status error:', error);
      throw error;
    }
  }
}

module.exports = VerificationMiddleware;