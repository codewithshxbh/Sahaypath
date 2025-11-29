const mysql = require('mysql2/promise');

async function checkDatabase() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sahaypath',
    });

    console.log('Connected to database');

    // Check all donor profiles
    const [profiles] = await connection.execute('SELECT user_id, preferred_time, availability_status, gender FROM donor_profiles');
    console.log('\n=== ALL DONOR PROFILES ===');
    profiles.forEach(profile => {
      console.log(`User ID: ${profile.user_id}`);
      console.log(`  preferred_time: "${profile.preferred_time}" (${typeof profile.preferred_time})`);
      console.log(`  availability_status: "${profile.availability_status}" (${typeof profile.availability_status})`);
      console.log(`  gender: "${profile.gender}" (${typeof profile.gender})`);
      console.log('---');
    });

    // Check for invalid preferred_time values
    const [invalidPreferredTime] = await connection.execute(
      "SELECT user_id, preferred_time FROM donor_profiles WHERE preferred_time NOT IN ('morning', 'afternoon', 'evening', 'anytime') AND preferred_time IS NOT NULL"
    );
    console.log('\n=== INVALID PREFERRED_TIME VALUES ===');
    console.log(invalidPreferredTime);

    // Check for invalid availability_status values
    const [invalidAvailability] = await connection.execute(
      "SELECT user_id, availability_status FROM donor_profiles WHERE availability_status NOT IN ('available', 'busy', 'unavailable') AND availability_status IS NOT NULL"
    );
    console.log('\n=== INVALID AVAILABILITY_STATUS VALUES ===');
    console.log(invalidAvailability);

    // Check for invalid gender values
    const [invalidGender] = await connection.execute(
      "SELECT user_id, gender FROM donor_profiles WHERE gender NOT IN ('male', 'female', 'other') AND gender IS NOT NULL"
    );
    console.log('\n=== INVALID GENDER VALUES ===');
    console.log(invalidGender);

  } catch (error) {
    console.error('Database error:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

checkDatabase();