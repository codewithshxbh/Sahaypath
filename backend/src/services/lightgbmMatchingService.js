const { PythonShell } = require('python-shell');
const path = require('path');

class LightGBMMatchingService {
  constructor() {
    this.pythonScriptPath = path.join(__dirname, 'lightgbm_matching.py');
  }

  /**
   * Find optimal donor matches using LightGBM ML model
   * @param {Object} request - Blood donation request
   * @param {Array} donors - Array of available donors
   * @returns {Promise<Array>} - Ranked matches with ML scores
   */
  async findMatches(request, donors) {
    return new Promise((resolve, reject) => {
      // Validate request has required fields
      if (!request.blood_type) {
        return reject(new Error('Request missing required field: blood_type'));
      }
      if (!request.latitude || !request.longitude) {
        return reject(new Error('Request missing required fields: latitude/longitude'));
      }

      // Filter and validate donors - only include those with complete data
      const validDonors = donors.filter(donor => {
        // Check required fields
        if (!donor.blood_type) {
          console.warn(`⚠️ Skipping donor ${donor.id}: missing blood_type`);
          return false;
        }
        if (!donor.latitude || !donor.longitude) {
          console.warn(`⚠️ Skipping donor ${donor.id}: missing location coordinates`);
          return false;
        }
        if (!donor.availability_status) {
          console.warn(`⚠️ Skipping donor ${donor.id}: missing availability_status`);
          return false;
        }
        if (donor.total_donations === null || donor.total_donations === undefined) {
          console.warn(`⚠️ Skipping donor ${donor.id}: missing total_donations`);
          return false;
        }
        if (!donor.date_of_birth) {
          console.warn(`⚠️ Skipping donor ${donor.id}: missing date_of_birth`);
          return false;
        }
        return true;
      });

      if (validDonors.length === 0) {
        return reject(new Error('No donors with complete required data available'));
      }

      console.log(`✅ Validated ${validDonors.length}/${donors.length} donors with complete data`);

      const options = {
        mode: 'json',
        pythonPath: 'python', // or specify full path to python in venv
        pythonOptions: ['-u'],
        scriptPath: path.dirname(this.pythonScriptPath),
        args: []
      };

      const pyshell = new PythonShell('lightgbm_matching.py', options);

      // Send input data - no default values
      const inputData = {
        request: {
          bloodType: request.blood_type,
          urgency: request.urgency_level || 'routine',
          location: {
            coordinates: [
              parseFloat(request.latitude),
              parseFloat(request.longitude)
            ],
            city: request.city || null
          },
          unitsNeeded: request.units_needed || 1,
          requiredBy: request.required_by
        },
        donors: validDonors.map(donor => ({
          id: donor.id,
          blood_type: donor.blood_type,
          location: {
            coordinates: [
              parseFloat(donor.latitude),
              parseFloat(donor.longitude)
            ],
            city: donor.city || null
          },
          availability_status: donor.availability_status,
          last_donation_date: donor.last_donation_date || null,
          total_donations: donor.total_donations,
          emergency_contact: donor.emergency_contact === 1 || donor.emergency_contact === true,
          max_travel_distance: donor.max_travel_distance || 25,
          preferred_time: donor.preferred_time || 'anytime',
          weight: donor.weight || null,
          medical_conditions: donor.medical_conditions || null,
          date_of_birth: donor.date_of_birth,
          first_name: donor.first_name,
          last_name: donor.last_name,
          phone: donor.phone,
          email: donor.email
        }))
      };

      pyshell.send(inputData);
      pyshell.end((err) => {
        if (err) {
          console.error('❌ Python shell error:', err);
          reject(err);
        }
      });

      let result = null;

      pyshell.on('message', (message) => {
        result = message;
      });

      pyshell.on('close', () => {
        if (result && result.success) {
          console.log(`✅ LightGBM matched ${result.totalEligible} donors`);
          resolve(result.matches);
        } else if (result) {
          reject(new Error(result.error || 'Matching failed'));
        } else {
          reject(new Error('No response from matching service'));
        }
      });

      pyshell.on('error', (err) => {
        console.error('❌ Python execution error:', err);
        reject(err);
      });
    });
  }

  /**
   * Get single donor match score
   * @param {Object} request - Blood donation request
   * @param {Object} donor - Single donor
   * @returns {Promise<Number>} - Match score 0-100
   */
  async getMatchScore(request, donor) {
    const matches = await this.findMatches(request, [donor]);
    return matches.length > 0 ? matches[0].matchScore : 0;
  }
}

module.exports = new LightGBMMatchingService();
