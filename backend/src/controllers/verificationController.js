const db = require('../config/database');
const fs = require('fs');
const path = require('path');
const verificationService = require('../services/verificationService');

class VerificationController {
  // Upload and process document
  async uploadDocument(req, res) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const { docType } = req.body;
      const validDocTypes = ['aadhaar', 'pan', 'hospital_registration'];
      
      if (!docType || !validDocTypes.includes(docType)) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(400).json({
          success: false,
          message: 'Invalid document type. Must be one of: aadhaar, pan, hospital_registration'
        });
      }

      const userId = req.user.userId;
      
      // Create verification record in database
      const insertQuery = `
        INSERT INTO user_verifications (id, user_id, verification_type, document_path, verification_status, created_at, updated_at)
        VALUES (UUID(), ?, ?, ?, 'pending', NOW(), NOW())
      `;
      
      const result = await db.query(insertQuery, [userId, docType, req.file.path]);
      
      // Get the created verification record
      const selectQuery = 'SELECT * FROM user_verifications WHERE user_id = ? AND verification_type = ? ORDER BY created_at DESC LIMIT 1';
      const verifications = await db.query(selectQuery, [userId, docType]);
      const verification = verifications[0];

      // Process document asynchronously
      setTimeout(async () => {
        try {
          await verificationService.processDocument(verification.id, req.file.path, docType);
        } catch (error) {
          console.error('Document processing error:', error);
        }
      }, 100);

      res.json({
        success: true,
        message: 'Document uploaded successfully. Processing in progress.',
        verificationId: verification.id,
        data: {
          id: verification.id,
          docType: verification.verification_type,
          status: verification.verification_status,
          createdAt: verification.created_at
        }
      });
    } catch (error) {
      console.error('Upload error:', error);
      
      // Clean up uploaded file on error
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      res.status(500).json({
        success: false,
        message: 'Failed to upload document',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }



  // Get all verification statuses for current user
  async getCurrentUserVerificationStatus(req, res) {
    try {
      console.log('🔍 getCurrentUserVerificationStatus called');
      console.log('📋 req.user:', req.user);
      
      if (!req.user) {
        console.error('❌ No user found in request');
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const userId = req.user.userId;
      console.log('👤 User ID:', userId);
      
      // The table should already exist from schema.sql, this is just for safety
      // No need to create table as it should exist from database migration
      
      const query = `
        SELECT verification_type, verification_status, extracted_data, created_at, updated_at 
        FROM user_verifications 
        WHERE user_id = ? 
        ORDER BY created_at DESC
      `;
      
      console.log('📊 Executing query with userId:', userId);
      const verifications = await db.query(query, [userId]);
      console.log('✅ Found verifications:', verifications.length);
      
      // Group by document type to get latest status for each type
      const statusByType = {};
      verifications.forEach(verification => {
        if (!statusByType[verification.verification_type] || 
            verification.created_at > statusByType[verification.verification_type].created_at) {
          statusByType[verification.verification_type] = verification;
        }
      });
      
      console.log('📋 Returning status by type:', Object.keys(statusByType));
      res.json({
        success: true,
        data: statusByType
      });
    } catch (error) {
      console.error('❌ Error fetching verification status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch verification status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  // Get verification status by ID
  async getVerificationStatus(req, res) {
    try {
      const { verificationId } = req.params;
      
      const query = 'SELECT * FROM verifications WHERE id = ?';
      const verifications = await db.query(query, [verificationId]);
      
      if (verifications.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Verification record not found'
        });
      }
      
      const verification = verifications[0];
      
      res.json({
        success: true,
        data: {
          id: verification.id,
          docType: verification.doc_type,
          status: verification.status,
          extractedFields: verification.extracted_fields ? JSON.parse(verification.extracted_fields) : null,
          createdAt: verification.created_at,
          updatedAt: verification.updated_at
        }
      });
    } catch (error) {
      console.error('Error fetching verification status:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch verification status',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
}

module.exports = new VerificationController();