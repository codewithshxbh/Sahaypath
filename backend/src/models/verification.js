// Verification table structure - using plain MySQL
// This file defines the verification table schema
// Run the SQL below to create the table:

/*
CREATE TABLE IF NOT EXISTS verifications (
  id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
  user_id VARCHAR(36) NOT NULL,
  doc_type ENUM('aadhaar', 'pan', 'hospital_registration') NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  status ENUM('pending', 'processing', 'verified', 'rejected', 'failed') DEFAULT 'pending',
  extracted_text TEXT,
  extracted_fields JSON,
  rejection_reason VARCHAR(500),
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_doc_type (doc_type)
);
*/

// This is a placeholder file - table structure is defined above
module.exports = {};