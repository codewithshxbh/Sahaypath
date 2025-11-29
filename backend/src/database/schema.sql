-- सहायPath Database Schema
-- MySQL 8.0+ Compatible

-- Drop database if exists and recreate
DROP DATABASE IF EXISTS sahaypath;
CREATE DATABASE sahaypath CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sahaypath;

-- Users and Authentication Table
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    user_type ENUM('donor', 'recipient', 'hospital', 'admin') NOT NULL,
    phone VARCHAR(20),
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    emergency_contact BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_user_type (user_type),
    INDEX idx_emergency (emergency_contact)
);

-- Donor Profiles Table
CREATE TABLE donor_profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE NOT NULL,
    gender ENUM('male', 'female', 'other') NOT NULL,
    blood_type ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    weight DECIMAL(5,2),
    aadhar_number VARCHAR(12),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    pincode VARCHAR(10),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    last_donation_date DATE,
    total_donations INT DEFAULT 0,
    max_travel_distance INT DEFAULT 25,
    preferred_time ENUM('morning', 'afternoon', 'evening', 'anytime'),
    donation_types JSON,
    medical_conditions TEXT,
    current_medications TEXT,
    availability_status ENUM('available', 'busy', 'unavailable') DEFAULT 'available',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_blood_type (blood_type),
    INDEX idx_location (latitude, longitude),
    INDEX idx_availability (availability_status),
    INDEX idx_city_state (city, state)
);

-- Hospital Profiles Table
CREATE TABLE hospital_profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    hospital_name VARCHAR(255) NOT NULL,
    registration_id VARCHAR(100) UNIQUE NOT NULL,
    contact_person_name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(10) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    hospital_type ENUM('government', 'private', 'charitable') DEFAULT 'private',
    license_number VARCHAR(100),
    departments JSON,
    bed_capacity INT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_location (latitude, longitude),
    INDEX idx_city_state (city, state),
    INDEX idx_hospital_type (hospital_type)
);

-- Blood Inventory Table
CREATE TABLE blood_inventory (
    id VARCHAR(36) PRIMARY KEY,
    hospital_id VARCHAR(36) NOT NULL,
    blood_type ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    current_units INT NOT NULL DEFAULT 0,
    minimum_threshold INT NOT NULL DEFAULT 10,
    expiry_date DATE,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (hospital_id) REFERENCES hospital_profiles(id) ON DELETE CASCADE,
    UNIQUE KEY unique_hospital_blood (hospital_id, blood_type),
    INDEX idx_blood_type (blood_type),
    INDEX idx_low_stock (current_units, minimum_threshold)
);

-- Donation Requests Table
CREATE TABLE donation_requests (
    id VARCHAR(36) PRIMARY KEY,
    hospital_id VARCHAR(36) NOT NULL,
    patient_name VARCHAR(255) NOT NULL,
    patient_id VARCHAR(100),
    blood_type ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    units_needed INT NOT NULL,
    urgency ENUM('critical', 'urgent', 'moderate', 'routine') NOT NULL,
    department VARCHAR(100),
    requesting_doctor VARCHAR(255),
    medical_reason TEXT NOT NULL,
    required_by TIMESTAMP NOT NULL,
    status ENUM('active', 'matched', 'completed', 'cancelled') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (hospital_id) REFERENCES hospital_profiles(id) ON DELETE CASCADE,
    INDEX idx_blood_type (blood_type),
    INDEX idx_urgency (urgency),
    INDEX idx_status (status),
    INDEX idx_required_by (required_by),
    INDEX idx_hospital_status (hospital_id, status)
);

-- Donation Matches Table
CREATE TABLE donation_matches (
    id VARCHAR(36) PRIMARY KEY,
    request_id VARCHAR(36) NOT NULL,
    donor_id VARCHAR(36) NOT NULL,
    hospital_id VARCHAR(36) NOT NULL,
    match_score DECIMAL(5,2),
    distance_km DECIMAL(8,2),
    compatibility_reason TEXT,
    estimated_response_time INT,
    status ENUM('pending', 'contacted', 'confirmed', 'completed', 'declined') DEFAULT 'pending',
    contacted_at TIMESTAMP NULL,
    response_at TIMESTAMP NULL,
    donation_completed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES donation_requests(id) ON DELETE CASCADE,
    FOREIGN KEY (donor_id) REFERENCES donor_profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (hospital_id) REFERENCES hospital_profiles(id) ON DELETE CASCADE,
    INDEX idx_request_status (request_id, status),
    INDEX idx_donor_status (donor_id, status),
    INDEX idx_match_score (match_score)
);

-- Donation History Table
CREATE TABLE donation_history (
    id VARCHAR(36) PRIMARY KEY,
    donor_id VARCHAR(36) NOT NULL,
    hospital_id VARCHAR(36) NOT NULL,
    request_id VARCHAR(36),
    blood_type ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    units_donated INT NOT NULL,
    donation_type ENUM('blood', 'platelet', 'plasma') NOT NULL,
    donation_date TIMESTAMP NOT NULL,
    pre_donation_hemoglobin DECIMAL(4,2),
    post_donation_condition ENUM('excellent', 'good', 'fair') DEFAULT 'good',
    next_eligible_date DATE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donor_profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (hospital_id) REFERENCES hospital_profiles(id) ON DELETE CASCADE,
    FOREIGN KEY (request_id) REFERENCES donation_requests(id) ON DELETE SET NULL,
    INDEX idx_donor_date (donor_id, donation_date),
    INDEX idx_hospital_date (hospital_id, donation_date),
    INDEX idx_donation_type (donation_type)
);

-- System Configuration Table
CREATE TABLE system_config (
    id INT AUTO_INCREMENT PRIMARY KEY,
    config_key VARCHAR(100) UNIQUE NOT NULL,
    config_value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert default system configuration
INSERT INTO system_config (config_key, config_value, description) VALUES
('app_name', 'सहायPath', 'Application name'),
('app_version', '1.0.0', 'Current application version'),
('max_match_radius_km', '50', 'Maximum matching radius in kilometers'),
('critical_alert_hours', '4', 'Hours before requirement for critical alerts'),
('donation_cooldown_days', '56', 'Minimum days between donations'),
('emergency_contact_radius_km', '25', 'Emergency contact radius in kilometers');