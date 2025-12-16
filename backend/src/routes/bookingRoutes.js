const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authMiddleware } = require('../middleware/auth');
const VerificationMiddleware = require('../middleware/verificationMiddleware');

const router = express.Router();

// Donor opts for a needy request (requires verified donor)
router.post(
  '/donor-opt/:requestId', 
  authMiddleware, 
  VerificationMiddleware.requireVerifiedUser,
  bookingController.donorOptForRequest
);

// Needy claims a donor (requires verified user)
router.post(
  '/needy-claim/:donorId',
  authMiddleware,
  VerificationMiddleware.requireVerifiedUser,
  bookingController.needyClaimDonor
);

// Donor responds to a claim (accept/reject)
router.put(
  '/donor-respond/:bookingId',
  authMiddleware,
  bookingController.donorRespondToClaim
);

// Hospital manages booking (approve/reject/complete)
router.put(
  '/hospital-respond/:bookingId',
  authMiddleware,
  VerificationMiddleware.requireVerifiedHospital,
  bookingController.hospitalRespondToBooking
);

// Get user's bookings (as donor or needy)
router.get(
  '/my-bookings',
  authMiddleware,
  bookingController.getUserBookings
);

// Get hospital's bookings to manage
router.get(
  '/hospital-bookings',
  authMiddleware,
  VerificationMiddleware.requireVerifiedHospital,
  bookingController.getHospitalBookings
);

module.exports = router;