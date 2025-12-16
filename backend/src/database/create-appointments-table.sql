-- Create appointments table
USE sahaypath;

CREATE TABLE IF NOT EXISTS appointments (
    id VARCHAR(36) PRIMARY KEY,
    needy_request_id VARCHAR(36) DEFAULT NULL,
    donation_request_id VARCHAR(36) DEFAULT NULL,
    hospital_id VARCHAR(36) NOT NULL,
    donor_id VARCHAR(36) NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    center_address TEXT,
    status ENUM('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show') DEFAULT 'scheduled',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_appointment_date (appointment_date),
    INDEX idx_donor_date (donor_id, appointment_date),
    INDEX idx_hospital_date (hospital_id, appointment_date),
    INDEX idx_status (status),
    CONSTRAINT appointments_ibfk_1 FOREIGN KEY (needy_request_id) REFERENCES needy_requests(id) ON DELETE SET NULL,
    CONSTRAINT appointments_ibfk_2 FOREIGN KEY (donation_request_id) REFERENCES donation_requests(id) ON DELETE SET NULL,
    CONSTRAINT appointments_ibfk_3 FOREIGN KEY (hospital_id) REFERENCES hospital_profiles(id) ON DELETE CASCADE,
    CONSTRAINT appointments_ibfk_4 FOREIGN KEY (donor_id) REFERENCES donor_profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
