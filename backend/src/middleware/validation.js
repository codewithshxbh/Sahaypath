const { body, validationResult } = require('express-validator');

// Validation error handler
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: errors.array()
    });
  }
  next();
};

// User registration validation
const validateUserRegistration = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  body('userType')
    .isIn(['user', 'hospital'])
    .withMessage('User type must be either user or hospital'),
  body('phone')
    .isMobilePhone('en-IN')
    .withMessage('Please provide a valid Indian phone number'),
  handleValidationErrors
];

// User login validation
const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
  handleValidationErrors
];

// Donor profile validation
const validateDonorProfile = [
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('First name must be between 2 and 100 characters'),
  body('lastName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Last name must be between 2 and 100 characters'),
  body('dateOfBirth')
    .isISO8601()
    .withMessage('Please provide a valid date of birth'),
  body('gender')
    .isIn(['male', 'female', 'other'])
    .withMessage('Gender must be male, female, or other'),
  body('bloodType')
    .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .withMessage('Please provide a valid blood type'),
  body('weight')
    .isFloat({ min: 45, max: 200 })
    .withMessage('Weight must be between 45 and 200 kg'),
  body('city')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('City must be between 2 and 100 characters'),
  body('district')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('District must be between 2 and 100 characters'),
  body('state')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('State must be between 2 and 100 characters'),
  body('pincode')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Please provide a valid Indian PIN code'),
  handleValidationErrors
];

// Hospital profile validation
const validateHospitalProfile = [
  body('hospitalName')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Hospital name must be between 2 and 255 characters'),
  body('registrationId')
    .trim()
    .isLength({ min: 5, max: 100 })
    .withMessage('Registration ID must be between 5 and 100 characters'),
  body('contactPersonName')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Contact person name must be between 2 and 255 characters'),
  body('address')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Address must be between 10 and 500 characters'),
  body('city')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('City must be between 2 and 100 characters'),
  body('district')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('District must be between 2 and 100 characters'),
  body('state')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('State must be between 2 and 100 characters'),
  body('pincode')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Please provide a valid Indian PIN code'),
  handleValidationErrors
];

// Donation request validation
const validateDonationRequest = [
  body('patientName')
    .trim()
    .isLength({ min: 2, max: 255 })
    .withMessage('Patient name must be between 2 and 255 characters'),
  body('bloodType')
    .isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])
    .withMessage('Please provide a valid blood type'),
  body('unitsNeeded')
    .isInt({ min: 1, max: 10 })
    .withMessage('Units needed must be between 1 and 10'),
  body('urgency')
    .isIn(['critical', 'urgent', 'moderate', 'routine'])
    .withMessage('Urgency must be critical, urgent, moderate, or routine'),
  body('requiredBy')
    .isISO8601()
    .withMessage('Please provide a valid required by date'),
  body('medicalReason')
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Medical reason must be between 10 and 1000 characters'),
  handleValidationErrors
];

module.exports = {
  validateUserRegistration,
  validateUserLogin,
  validateDonorProfile,
  validateHospitalProfile,
  validateDonationRequest,
  handleValidationErrors
};