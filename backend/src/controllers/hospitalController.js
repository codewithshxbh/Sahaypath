const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

class HospitalController {
  // Complete hospital profile registration
  async createProfile(req, res) {
    try {
      const { userId } = req.user;
      const {
        hospitalName, registrationId, contactPersonName, address, city, state,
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
          address, city, state, pincode, latitude, longitude, hospital_type,
          license_number, departments, bed_capacity
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          profileId, userId, hospitalName, registrationId, contactPersonName,
          address, city, state, pincode, latitude, longitude,
          hospitalType || 'private', licenseNumber,
          JSON.stringify(departments || []), bedCapacity
        ]
      );

      // Initialize blood inventory for the hospital
      const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
      const inventoryPromises = bloodTypes.map(bloodType => 
        db.query(
          `INSERT INTO blood_inventory (id, hospital_id, blood_type, current_units, minimum_threshold)
           VALUES (?, ?, ?, 0, 10)`,
          [uuidv4(), profileId, bloodType]
        )
      );
      await Promise.all(inventoryPromises);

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

      // Get inventory
      const inventory = await db.query(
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
}

module.exports = new HospitalController();