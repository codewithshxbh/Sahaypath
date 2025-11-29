const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

class AuthController {
  // User Registration
  async register(req, res) {
    try {
      const { email, password, userType, phone } = req.body;

      // Check if user already exists
      const existingUser = await db.query(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if (existingUser.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'User with this email already exists'
        });
      }

      // Hash password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      // Create user
      const userId = uuidv4();
      await db.query(
        `INSERT INTO users (id, email, password_hash, user_type, phone) 
         VALUES (?, ?, ?, ?, ?)`,
        [userId, email, hashedPassword, userType, phone]
      );

      // Generate JWT token
      const token = jwt.sign(
        { userId, email, userType },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: {
          userId,
          email,
          userType,
          token
        }
      });

    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during registration'
      });
    }
  }

  // User Login
  async login(req, res) {
    try {
      const { email, password } = req.body;

      // Find user by email
      const users = await db.query(
        'SELECT id, email, password_hash, user_type, is_active FROM users WHERE email = ?',
        [email]
      );

      if (users.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      const user = users[0];

      // Check if user is active
      if (!user.is_active) {
        return res.status(401).json({
          success: false,
          message: 'Account is deactivated'
        });
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, email: user.email, userType: user.user_type },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
      );

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          userId: user.id,
          email: user.email,
          userType: user.user_type,
          token
        }
      });

    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during login'
      });
    }
  }

  // Get User Profile
  async getProfile(req, res) {
    try {
      const { userId } = req.user;

      const users = await db.query(
        `SELECT u.id, u.email, u.user_type, u.phone, u.is_verified, u.emergency_contact,
                u.created_at, u.updated_at
         FROM users u WHERE u.id = ?`,
        [userId]
      );

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const user = users[0];

      // Get profile-specific data based on user type
      let profileData = null;
      
      if (user.user_type === 'donor') {
        const donors = await db.query(
          'SELECT * FROM donor_profiles WHERE user_id = ?',
          [userId]
        );
        profileData = donors[0] || null;
      } else if (user.user_type === 'hospital') {
        const hospitals = await db.query(
          'SELECT * FROM hospital_profiles WHERE user_id = ?',
          [userId]
        );
        profileData = hospitals[0] || null;
      }

      res.json({
        success: true,
        data: {
          user,
          profile: profileData
        }
      });

    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error while fetching profile'
      });
    }
  }

  // Verify Token (for middleware use)
  async verifyToken(req, res) {
    try {
      const { userId } = req.user;

      const users = await db.query(
        'SELECT id, email, user_type FROM users WHERE id = ? AND is_active = true',
        [userId]
      );

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found or inactive'
        });
      }

      res.json({
        success: true,
        data: users[0]
      });

    } catch (error) {
      console.error('Token verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during token verification'
      });
    }
  }
}

module.exports = new AuthController();