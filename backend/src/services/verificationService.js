const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const db = require('../config/database');

class VerificationService {
  constructor() {
    this.pythonScriptPath = path.join(__dirname, '..', 'python', 'ocr_processor.py');
  }

  /**
   * Process document asynchronously with OCR and validation
   * @param {string} verificationId - The verification record ID
   * @param {string} filePath - Path to the uploaded file
   * @param {string} docType - Type of document (aadhaar, pan, hospital_registration)
   */
  async processDocument(verificationId, filePath, docType) {
    try {
      console.log(`Processing ${docType} document: ${verificationId}`);
      
      // Update status to processing
      await this.updateVerificationStatus(verificationId, 'processing');
      
      // Extract text using OCR
      const extractedText = await this.extractTextWithOCR(filePath);
      
      // Validate document based on type
      const validation = this.validateDocument(extractedText, docType);
      
      // Determine final status
      const finalStatus = validation.isValid ? 'verified' : 'rejected';
      
      // Update verification record with results
      const updateQuery = `
        UPDATE user_verifications 
        SET verification_status = ?, extracted_data = ?, updated_at = NOW()
        WHERE id = ?
      `;
      
      await db.execute(updateQuery, [
        finalStatus,
        JSON.stringify({
          extractedText,
          extractedFields: validation.extractedFields || {}
        }),
        verificationId
      ]);
      
      // Clean up the uploaded file
      this.cleanupFile(filePath);
      
      console.log(`Document processing completed for ${verificationId}: ${finalStatus}`);
      
      return {
        status: finalStatus,
        extractedText,
        validation
      };
      
    } catch (error) {
      console.error('Document processing error:', error);
      
      // Update status to failed
      await this.updateVerificationStatus(verificationId, 'failed');
      
      // Clean up file
      this.cleanupFile(filePath);
      
      throw error;
    }
  }

  /**
   * Extract text from image using Python OCR service
   * @param {string} filePath - Path to the image file
   * @returns {Promise<string>} Extracted text
   */
  async extractTextWithOCR(filePath) {
    return new Promise((resolve, reject) => {
      const pythonProcess = spawn('python', [this.pythonScriptPath, filePath]);
      
      let output = '';
      let errorOutput = '';
      
      pythonProcess.stdout.on('data', (data) => {
        output += data.toString();
      });
      
      pythonProcess.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });
      
      pythonProcess.on('close', (code) => {
        if (code === 0) {
          try {
            const result = JSON.parse(output);
            resolve(result.text || '');
          } catch (e) {
            resolve(output.trim());
          }
        } else {
          reject(new Error(`OCR processing failed: ${errorOutput}`));
        }
      });
      
      pythonProcess.on('error', (error) => {
        reject(new Error(`Failed to start OCR process: ${error.message}`));
      });
    });
  }

  /**
   * Validate extracted text based on document type
   * @param {string} text - Extracted text from OCR
   * @param {string} docType - Document type
   * @returns {Object} Validation result
   */
  validateDocument(text, docType) {
    const lowerText = text.toLowerCase();
    
    switch (docType) {
      case 'aadhaar':
        return this.validateAadhaar(text, lowerText);
      case 'pan':
        return this.validatePAN(text, lowerText);
      case 'hospital_registration':
        return this.validateHospitalRegistration(text, lowerText);
      default:
        return {
          isValid: false,
          error: 'Unknown document type',
          extractedFields: {}
        };
    }
  }

  /**
   * Validate Aadhaar card
   * @param {string} text - Original text
   * @param {string} lowerText - Lowercase text for matching
   * @returns {Object} Validation result
   */
  validateAadhaar(text, lowerText) {
    const result = {
      isValid: false,
      extractedFields: {},
      errors: []
    };

    // Check for Aadhaar indicators
    const aadhaarIndicators = [
      'aadhaar', 'aadhar', 'आधार', 'unique identification authority',
      'government of india', 'भारत सरकार'
    ];
    
    const hasAadhaarIndicator = aadhaarIndicators.some(indicator => 
      lowerText.includes(indicator.toLowerCase())
    );

    if (!hasAadhaarIndicator) {
      result.errors.push('No Aadhaar card indicators found');
      return result;
    }

    // Extract Aadhaar number (12 digits)
    const aadhaarMatch = text.match(/\b\d{4}\s*\d{4}\s*\d{4}\b/);
    if (aadhaarMatch) {
      result.extractedFields.aadhaarNumber = aadhaarMatch[0].replace(/\s/g, '');
    } else {
      result.errors.push('Aadhaar number not found');
    }

    // Extract name (typically after "Name:" or similar)
    const namePatterns = [
      /(?:name\s*:?\s*)([A-Za-z\s]+)/i,
      /(?:नाम\s*:?\s*)([A-Za-z\s]+)/i
    ];
    
    for (const pattern of namePatterns) {
      const nameMatch = text.match(pattern);
      if (nameMatch && nameMatch[1].trim().length > 1) {
        result.extractedFields.name = nameMatch[1].trim();
        break;
      }
    }

    // Extract date of birth
    const dobPatterns = [
      /(?:dob|date of birth|जन्म तिथि)\s*:?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
      /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/
    ];
    
    for (const pattern of dobPatterns) {
      const dobMatch = text.match(pattern);
      if (dobMatch) {
        result.extractedFields.dateOfBirth = dobMatch[1];
        break;
      }
    }

    // Validation logic
    if (result.extractedFields.aadhaarNumber && 
        result.extractedFields.name && 
        result.extractedFields.name.length > 2) {
      result.isValid = true;
    } else {
      if (!result.extractedFields.aadhaarNumber) {
        result.errors.push('Valid Aadhaar number not found');
      }
      if (!result.extractedFields.name || result.extractedFields.name.length <= 2) {
        result.errors.push('Valid name not found');
      }
    }

    return result;
  }

  /**
   * Validate PAN card
   * @param {string} text - Original text
   * @param {string} lowerText - Lowercase text for matching
   * @returns {Object} Validation result
   */
  validatePAN(text, lowerText) {
    const result = {
      isValid: false,
      extractedFields: {},
      errors: []
    };

    // Check for PAN indicators
    const panIndicators = [
      'permanent account number', 'income tax department', 
      'govt of india', 'pan card', 'pancard'
    ];
    
    const hasPanIndicator = panIndicators.some(indicator => 
      lowerText.includes(indicator.toLowerCase())
    );

    if (!hasPanIndicator) {
      result.errors.push('No PAN card indicators found');
      return result;
    }

    // Extract PAN number (format: ABCDE1234F)
    const panMatch = text.match(/\b[A-Z]{5}\d{4}[A-Z]\b/);
    if (panMatch) {
      result.extractedFields.panNumber = panMatch[0];
    } else {
      result.errors.push('PAN number not found');
    }

    // Extract name
    const namePatterns = [
      /(?:name\s*:?\s*)([A-Za-z\s]+)/i,
      /(?:नाम\s*:?\s*)([A-Za-z\s]+)/i
    ];
    
    for (const pattern of namePatterns) {
      const nameMatch = text.match(pattern);
      if (nameMatch && nameMatch[1].trim().length > 1) {
        result.extractedFields.name = nameMatch[1].trim();
        break;
      }
    }

    // Extract father's name
    const fatherNamePatterns = [
      /(?:father'?s?\s*name\s*:?\s*)([A-Za-z\s]+)/i,
      /(?:पिता का नाम\s*:?\s*)([A-Za-z\s]+)/i
    ];
    
    for (const pattern of fatherNamePatterns) {
      const fatherMatch = text.match(pattern);
      if (fatherMatch && fatherMatch[1].trim().length > 1) {
        result.extractedFields.fatherName = fatherMatch[1].trim();
        break;
      }
    }

    // Extract date of birth
    const dobMatch = text.match(/(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/);
    if (dobMatch) {
      result.extractedFields.dateOfBirth = dobMatch[1];
    }

    // Validation logic
    if (result.extractedFields.panNumber && 
        result.extractedFields.name && 
        result.extractedFields.name.length > 2) {
      result.isValid = true;
    } else {
      if (!result.extractedFields.panNumber) {
        result.errors.push('Valid PAN number not found');
      }
      if (!result.extractedFields.name || result.extractedFields.name.length <= 2) {
        result.errors.push('Valid name not found');
      }
    }

    return result;
  }

  /**
   * Validate Hospital Registration document
   * @param {string} text - Original text
   * @param {string} lowerText - Lowercase text for matching
   * @returns {Object} Validation result
   */
  validateHospitalRegistration(text, lowerText) {
    const result = {
      isValid: false,
      extractedFields: {},
      errors: []
    };

    // Check for hospital registration indicators
    const hospitalIndicators = [
      'hospital', 'medical', 'clinic', 'healthcare', 'registration',
      'license', 'permit', 'certificate', 'authority', 'health department'
    ];
    
    const hasHospitalIndicator = hospitalIndicators.some(indicator => 
      lowerText.includes(indicator.toLowerCase())
    );

    if (!hasHospitalIndicator) {
      result.errors.push('No hospital registration indicators found');
      return result;
    }

    // Extract registration/license number
    const registrationPatterns = [
      /(?:registration|license|permit)\s*(?:no|number|#)\s*:?\s*([A-Z0-9\/\-]+)/i,
      /(?:reg|lic)\s*(?:no|#)\s*:?\s*([A-Z0-9\/\-]+)/i,
      /\b([A-Z]{2,}\d{4,}[A-Z0-9]*)\b/
    ];
    
    for (const pattern of registrationPatterns) {
      const regMatch = text.match(pattern);
      if (regMatch && regMatch[1].trim().length > 3) {
        result.extractedFields.registrationNumber = regMatch[1].trim();
        break;
      }
    }

    // Extract hospital/clinic name
    const namePatterns = [
      /(?:hospital|clinic|medical center|healthcare)\s*:?\s*([A-Za-z\s&\.\-]+)/i,
      /([A-Za-z\s&\.\-]+)\s*(?:hospital|clinic|medical center|healthcare)/i
    ];
    
    for (const pattern of namePatterns) {
      const nameMatch = text.match(pattern);
      if (nameMatch && nameMatch[1].trim().length > 3) {
        result.extractedFields.hospitalName = nameMatch[1].trim();
        break;
      }
    }

    // Extract address
    const addressPatterns = [
      /(?:address\s*:?\s*)([A-Za-z0-9\s,\.\-\/]+)/i,
      /(?:स्थान|पता\s*:?\s*)([A-Za-z0-9\s,\.\-\/]+)/i
    ];
    
    for (const pattern of addressPatterns) {
      const addressMatch = text.match(pattern);
      if (addressMatch && addressMatch[1].trim().length > 5) {
        result.extractedFields.address = addressMatch[1].trim();
        break;
      }
    }

    // Extract validity/expiry date
    const validityPatterns = [
      /(?:valid|expires?|expiry)\s*(?:till|until|upto)?\s*:?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i,
      /(?:वैधता|समाप्ति)\s*:?\s*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/i
    ];
    
    for (const pattern of validityPatterns) {
      const validityMatch = text.match(pattern);
      if (validityMatch) {
        result.extractedFields.validityDate = validityMatch[1];
        break;
      }
    }

    // Validation logic
    if (result.extractedFields.registrationNumber && 
        result.extractedFields.hospitalName && 
        result.extractedFields.hospitalName.length > 3) {
      result.isValid = true;
    } else {
      if (!result.extractedFields.registrationNumber) {
        result.errors.push('Registration/License number not found');
      }
      if (!result.extractedFields.hospitalName || result.extractedFields.hospitalName.length <= 3) {
        result.errors.push('Valid hospital/clinic name not found');
      }
    }

    return result;
  }

  /**
   * Update verification status in database
   * @param {string} verificationId - Verification record ID
   * @param {string} status - New status
   */
  async updateVerificationStatus(verificationId, status) {
    const query = 'UPDATE user_verifications SET verification_status = ?, updated_at = NOW() WHERE id = ?';
    await db.execute(query, [status, verificationId]);
  }

  /**
   * Clean up uploaded file
   * @param {string} filePath - Path to file to delete
   */
  cleanupFile(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Cleaned up file: ${filePath}`);
      }
    } catch (error) {
      console.error(`Failed to cleanup file ${filePath}:`, error);
    }
  }
}

module.exports = new VerificationService();