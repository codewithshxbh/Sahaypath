const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');
const VerificationMiddleware = require('../middleware/verificationMiddleware');

class BookingController {
  // Donor opts for a needy request
  async donorOptForRequest(req, res) {
    try {
      const { requestId } = req.params;
      const { bloodUnits, preferredDate, preferredTime, notes } = req.body;

      if (!requestId || !bloodUnits || !preferredDate || !preferredTime) {
        return res.status(400).json({
          success: false,
          message: 'Request ID, blood units, preferred date and time are required'
        });
      }

      // Get donor profile
      const [donorProfile] = await db.query(
        'SELECT id, user_id FROM donor_profiles WHERE user_id = ?',
        [req.user.id]
      );

      if (donorProfile.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor profile not found'
        });
      }

      // Get request details
      const [request] = await db.query(
        'SELECT id, hospital_id, blood_type_needed, units_needed FROM donation_requests WHERE id = ?',
        [requestId]
      );

      if (request.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donation request not found'
        });
      }

      // Check if already opted
      const [existingBooking] = await db.query(
        'SELECT id FROM donation_bookings WHERE request_id = ? AND donor_id = ?',
        [requestId, donorProfile[0].id]
      );

      if (existingBooking.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'You have already opted for this request'
        });
      }

      const bookingId = uuidv4();
      
      await db.query(
        `INSERT INTO donation_bookings (
          id, request_id, donor_id, hospital_id, booking_type, 
          blood_units_requested, preferred_date, preferred_time
        ) VALUES (?, ?, ?, ?, 'donor_opted', ?, ?, ?)`,
        [
          bookingId, requestId, donorProfile[0].id, request[0].hospital_id,
          bloodUnits, preferredDate, preferredTime
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Successfully opted for donation request. Hospital will review and schedule.',
        data: { bookingId }
      });

    } catch (error) {
      console.error('Donor opt error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to opt for donation request'
      });
    }
  }

  // Needy claims a donor
  async needyClaimDonor(req, res) {
    try {
      const { donorId } = req.params;
      const { preferredDate, preferredTime, preferredHospitalId, bloodUnits, urgency } = req.body;

      if (!donorId || !preferredDate || !preferredTime || !preferredHospitalId || !bloodUnits) {
        return res.status(400).json({
          success: false,
          message: 'Donor ID, preferred date, time, hospital, and blood units are required'
        });
      }

      // Create a donation request for this claim
      const requestId = uuidv4();
      const patientName = req.body.patientName || 'Emergency Patient';
      const urgencyLevel = urgency || 'medium';

      // Get donor's blood type
      const [donor] = await db.query(
        'SELECT blood_type FROM donor_profiles WHERE id = ?',
        [donorId]
      );

      if (donor.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Donor not found'
        });
      }

      // Create the donation request
      await db.query(
        `INSERT INTO donation_requests (
          id, hospital_id, patient_name, blood_type_needed, units_needed, 
          urgency_level, case_description, required_by, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY), 'active')`,
        [
          requestId, preferredHospitalId, patientName, donor[0].blood_type,
          bloodUnits, urgencyLevel, `Claimed donation from specific donor`
        ]
      );

      const bookingId = uuidv4();
      
      await db.query(
        `INSERT INTO donation_bookings (
          id, request_id, donor_id, hospital_id, booking_type,
          blood_units_requested, preferred_date, preferred_time, preferred_hospital_id
        ) VALUES (?, ?, ?, ?, 'needy_claimed', ?, ?, ?, ?)`,
        [
          bookingId, requestId, donorId, preferredHospitalId,
          bloodUnits, preferredDate, preferredTime, preferredHospitalId
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Successfully claimed donor. Donor will be notified to accept the donation request.',
        data: { bookingId, requestId }
      });

    } catch (error) {
      console.error('Needy claim error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to claim donor'
      });
    }
  }

  // Donor responds to a claim (accept/reject)
  async donorRespondToClaim(req, res) {
    try {
      const { bookingId } = req.params;
      const { status, scheduledDate, scheduledTime, notes } = req.body;

      if (!['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be either accepted or rejected'
        });
      }

      // Get booking details
      const [booking] = await db.query(
        `SELECT db.*, dp.user_id 
         FROM donation_bookings db 
         JOIN donor_profiles dp ON db.donor_id = dp.id 
         WHERE db.id = ?`,
        [bookingId]
      );

      if (booking.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      if (booking[0].user_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized to respond to this booking'
        });
      }

      const updateData = {
        donor_status: status,
        donor_response_at: new Date()
      };

      if (status === 'accepted' && scheduledDate && scheduledTime) {
        updateData.scheduled_date = scheduledDate;
        updateData.scheduled_time = scheduledTime;
      }

      await db.query(
        `UPDATE donation_bookings 
         SET donor_status = ?, donor_response_at = ?, scheduled_date = ?, scheduled_time = ?
         WHERE id = ?`,
        [status, updateData.donor_response_at, updateData.scheduled_date, updateData.scheduled_time, bookingId]
      );

      res.json({
        success: true,
        message: status === 'accepted' 
          ? 'Donation request accepted. Hospital will review and confirm the schedule.' 
          : 'Donation request rejected.',
        data: { bookingId, status }
      });

    } catch (error) {
      console.error('Donor response error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to respond to donation claim'
      });
    }
  }

  // Hospital approves/rejects booking
  async hospitalRespondToBooking(req, res) {
    try {
      const { bookingId } = req.params;
      const { status, scheduledDate, scheduledTime, notes } = req.body;

      if (!['approved', 'rejected', 'completed'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be approved, rejected, or completed'
        });
      }

      // Verify hospital ownership
      const [booking] = await db.query(
        `SELECT db.*, hp.user_id 
         FROM donation_bookings db 
         JOIN hospital_profiles hp ON db.hospital_id = hp.id 
         WHERE db.id = ?`,
        [bookingId]
      );

      if (booking.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Booking not found'
        });
      }

      if (booking[0].user_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized to manage this booking'
        });
      }

      await db.query(
        `UPDATE donation_bookings 
         SET hospital_status = ?, hospital_response_at = ?, scheduled_date = ?, scheduled_time = ?, completion_notes = ?
         WHERE id = ?`,
        [status, new Date(), scheduledDate, scheduledTime, notes, bookingId]
      );

      // If completed, update donor's donation history
      if (status === 'completed') {
        await db.query(
          `UPDATE donor_profiles 
           SET total_donations = total_donations + 1, last_donation_date = CURDATE()
           WHERE id = ?`,
          [booking[0].donor_id]
        );
      }

      res.json({
        success: true,
        message: `Booking ${status} successfully.`,
        data: { bookingId, status }
      });

    } catch (error) {
      console.error('Hospital response error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to respond to booking'
      });
    }
  }

  // Get user's bookings (donor or needy perspective)
  async getUserBookings(req, res) {
    try {
      const { status } = req.query;
      
      // Get as donor
      let donorBookingsQuery = `
        SELECT 
          db.*, 
          dr.patient_name, dr.blood_type_needed, dr.urgency_level,
          hp.hospital_name, hp.city as hospital_city
        FROM donation_bookings db
        JOIN donation_requests dr ON db.request_id = dr.id
        JOIN hospital_profiles hp ON db.hospital_id = hp.id
        JOIN donor_profiles dp ON db.donor_id = dp.id
        WHERE dp.user_id = ?
      `;

      if (status) {
        donorBookingsQuery += ` AND db.donor_status = '${status}'`;
      }

      donorBookingsQuery += ` ORDER BY db.created_at DESC`;

      const [donorBookings] = await db.query(donorBookingsQuery, [req.user.id]);

      res.json({
        success: true,
        data: {
          asdonor: donorBookings,
          asNeedy: [] // TODO: Implement needy bookings if needed
        }
      });

    } catch (error) {
      console.error('Get user bookings error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user bookings'
      });
    }
  }

  // Get hospital's bookings to manage
  async getHospitalBookings(req, res) {
    try {
      const { status } = req.query;
      
      let query = `
        SELECT 
          db.*,
          dr.patient_name, dr.blood_type_needed, dr.urgency_level, dr.case_description,
          dp.first_name, dp.last_name, dp.blood_type as donor_blood_type,
          u.phone as donor_phone
        FROM donation_bookings db
        JOIN donation_requests dr ON db.request_id = dr.id
        JOIN donor_profiles dp ON db.donor_id = dp.id
        JOIN users u ON dp.user_id = u.id
        JOIN hospital_profiles hp ON db.hospital_id = hp.id
        WHERE hp.user_id = ?
      `;

      if (status) {
        query += ` AND db.hospital_status = '${status}'`;
      }

      query += ` ORDER BY db.created_at DESC`;

      const [bookings] = await db.query(query, [req.user.id]);

      res.json({
        success: true,
        data: bookings
      });

    } catch (error) {
      console.error('Get hospital bookings error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get hospital bookings'
      });
    }
  }
}

module.exports = new BookingController();