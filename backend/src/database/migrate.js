require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs').promises;
const path = require('path');

async function migrate() {
  let connection;
  try {
    console.log('🚀 Starting database migration...');
    console.log('📊 Database config:', {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      database: process.env.DB_NAME,
      hasPassword: !!process.env.DB_PASSWORD
    });
    
    // Create connection without selecting database first
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      multipleStatements: true
    });

    console.log('✅ Database connected successfully');
    
    // Create database if it doesn't exist
    await connection.execute(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}`);
    console.log('✅ Database created/verified');
    
    // Close connection and reconnect to the specific database
    await connection.end();
    
    connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      multipleStatements: true
    });
    
    console.log('✅ Connected to database:', process.env.DB_NAME);
    
    // Read and execute the schema
    const schemaPath = path.join(__dirname, 'schema-tables.sql');
    const schema = await fs.readFile(schemaPath, 'utf8');
    
    // Split into individual CREATE TABLE statements
    const statements = schema
      .split(/(?=CREATE TABLE)/g)
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && stmt.startsWith('CREATE TABLE'));
    
    console.log(`📋 Found ${statements.length} table creation statements`);
    
    // Execute each CREATE TABLE statement
    for (const statement of statements) {
      try {
        await connection.execute(statement);
        const tableName = statement.match(/CREATE TABLE (\w+)/)?.[1] || 'unknown';
        console.log('✅ Created table:', tableName);
      } catch (error) {
        console.error('❌ Error creating table:', error.message);
        // Continue with other tables
      }
    }
    
    // Insert default configuration
    try {
      await connection.execute(`
        INSERT IGNORE INTO system_config (config_key, config_value, description) VALUES
        ('app_name', 'सहायPath', 'Application name'),
        ('app_version', '1.0.0', 'Current application version'),
        ('max_match_radius_km', '50', 'Maximum matching radius in kilometers'),
        ('critical_alert_hours', '4', 'Hours before requirement for critical alerts'),
        ('donation_cooldown_days', '56', 'Minimum days between donations'),
        ('emergency_contact_radius_km', '25', 'Emergency contact radius in kilometers')
      `);
      console.log('✅ Default configuration inserted');
    } catch (error) {
      console.log('ℹ️  Configuration already exists or error:', error.message);
    }
    
    console.log('🎉 Database migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
    process.exit(0);
  }
}

// Run migration if called directly
if (require.main === module) {
  migrate();
}

module.exports = migrate;