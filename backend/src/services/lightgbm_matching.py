#!/usr/bin/env python3
"""
LightGBM-based Blood Donor Matching Service
Advanced ML model for optimal donor-request matching
"""

import sys
import json
import pickle
import os
from datetime import datetime, timedelta
import numpy as np
import lightgbm as lgb
from pathlib import Path

# Blood type compatibility matrix
BLOOD_COMPATIBILITY = {
    "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    "O+": ["O+", "A+", "B+", "AB+"],
    "A-": ["A-", "A+", "AB-", "AB+"],
    "A+": ["A+", "AB+"],
    "B-": ["B-", "B+", "AB-", "AB+"],
    "B+": ["B+", "AB+"],
    "AB-": ["AB-", "AB+"],
    "AB+": ["AB+"],
}

# Blood type encoding for ML
BLOOD_TYPE_ENCODING = {
    "O-": 0, "O+": 1, "A-": 2, "A+": 3,
    "B-": 4, "B+": 5, "AB-": 6, "AB+": 7
}

URGENCY_ENCODING = {
    "routine": 0, "moderate": 1, "urgent": 2, "critical": 3
}

AVAILABILITY_ENCODING = {
    "unavailable": 0, "busy": 1, "available": 2
}

TIME_PREFERENCE_ENCODING = {
    "morning": 0, "afternoon": 1, "evening": 2, "anytime": 3
}


class BloodMatchingModel:
    """LightGBM model for blood donor matching"""
    
    def __init__(self, model_path=None):
        """Initialize the matching model"""
        self.model = None
        self.model_path = model_path or os.path.join(
            os.path.dirname(__file__), 
            'models', 
            'lightgbm_matcher.pkl'
        )
        
        # Load or train model
        if os.path.exists(self.model_path):
            self.load_model()
        else:
            self.train_default_model()
    
    def load_model(self):
        """Load pre-trained model from disk"""
        try:
            with open(self.model_path, 'rb') as f:
                self.model = pickle.load(f)
            print(f"✅ Loaded LightGBM model from {self.model_path}", file=sys.stderr)
        except Exception as e:
            print(f"⚠️ Error loading model: {e}", file=sys.stderr)
            self.train_default_model()
    
    def save_model(self):
        """Save trained model to disk"""
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        with open(self.model_path, 'wb') as f:
            pickle.dump(self.model, f)
        print(f"✅ Saved model to {self.model_path}", file=sys.stderr)
    
    def train_default_model(self):
        """Train a default model with synthetic data"""
        print("🔄 Training default LightGBM model...", file=sys.stderr)
        
        # Generate synthetic training data
        np.random.seed(42)
        n_samples = 10000
        
        # Features
        X = np.random.rand(n_samples, 15)
        
        # Target: match success probability (0-1)
        # Higher scores for:
        # - Exact blood type match
        # - Shorter distance
        # - Higher urgency with emergency contacts
        # - More experienced donors
        # - Available donors
        y = (
            X[:, 0] * 0.3 +  # Blood type compatibility
            (1 - X[:, 1]) * 0.25 +  # Distance (inverse)
            X[:, 2] * 0.2 +  # Urgency match
            X[:, 3] * 0.15 +  # Donor experience
            X[:, 4] * 0.1    # Time preference match
        ) + np.random.normal(0, 0.05, n_samples)
        
        y = np.clip(y, 0, 1)
        
        # Train LightGBM model
        params = {
            'objective': 'regression',
            'metric': 'rmse',
            'boosting_type': 'gbdt',
            'num_leaves': 31,
            'learning_rate': 0.05,
            'feature_fraction': 0.9,
            'bagging_fraction': 0.8,
            'bagging_freq': 5,
            'verbose': -1,
            'max_depth': 6,
            'min_child_samples': 20,
            'reg_alpha': 0.1,
            'reg_lambda': 0.1,
        }
        
        train_data = lgb.Dataset(X, label=y)
        self.model = lgb.train(
            params,
            train_data,
            num_boost_round=100,
            valid_sets=[train_data],
            callbacks=[lgb.early_stopping(stopping_rounds=10)]
        )
        
        self.save_model()
        print("✅ Default model trained successfully", file=sys.stderr)
    
    def calculate_distance(self, coord1, coord2):
        """Calculate distance using Haversine formula"""
        lat1, lon1 = coord1
        lat2, lon2 = coord2
        
        R = 6371  # Earth's radius in km
        dlat = np.radians(lat2 - lat1)
        dlon = np.radians(lon2 - lon1)
        
        a = (np.sin(dlat/2)**2 + 
             np.cos(np.radians(lat1)) * np.cos(np.radians(lat2)) * 
             np.sin(dlon/2)**2)
        c = 2 * np.arctan2(np.sqrt(a), np.sqrt(1-a))
        
        return R * c
    
    def extract_features(self, request, donor):
        """Extract features for ML model - strict validation, no defaults"""
        features = []
        
        # Validate required fields
        if 'blood_type' not in donor or not donor['blood_type']:
            raise ValueError(f"Donor {donor.get('id', 'unknown')} missing required field: blood_type")
        if 'bloodType' not in request or not request['bloodType']:
            raise ValueError("Request missing required field: bloodType")
        
        # 1. Blood type compatibility score (0-1)
        donor_blood = donor['blood_type']
        request_blood = request['bloodType']
        
        if request_blood in BLOOD_COMPATIBILITY:
            compatible_types = BLOOD_COMPATIBILITY[request_blood]
            if donor_blood == request_blood:
                blood_score = 1.0  # Exact match
            elif donor_blood in compatible_types:
                blood_score = 0.7  # Compatible
            else:
                blood_score = 0.0  # Incompatible
        else:
            blood_score = 0.0
        features.append(blood_score)
        
        # 2. Normalized distance (0-1, where 0 is far, 1 is close)
        request_coords = request.get('location', {}).get('coordinates')
        donor_coords = donor.get('location', {}).get('coordinates')
        
        if not request_coords or len(request_coords) != 2:
            raise ValueError("Request missing valid location coordinates")
        if not donor_coords or len(donor_coords) != 2:
            raise ValueError(f"Donor {donor.get('id', 'unknown')} missing valid location coordinates")
        
        if request_coords and donor_coords and len(request_coords) == 2 and len(donor_coords) == 2:
            distance_km = self.calculate_distance(request_coords, donor_coords)
            max_distance = donor.get('max_travel_distance', 50)
            distance_score = max(0, 1 - (distance_km / max_distance))
        features.append(distance_score)
        
        # 3. Urgency level (0-1)
        urgency = request.get('urgency', 'routine')
        urgency_score = URGENCY_ENCODING.get(urgency, 0) / 3.0
        features.append(urgency_score)
        
        # 4. Donor experience (0-1, normalized by max donations)
        if 'total_donations' not in donor or donor['total_donations'] is None:
            raise ValueError(f"Donor {donor.get('id', 'unknown')} missing required field: total_donations")
        total_donations = donor['total_donations']
        experience_score = min(total_donations / 20, 1.0)
        features.append(experience_score)
        
        # 5. Time preference match (0-1)
        current_hour = datetime.now().hour
        preferred_time = donor.get('preferred_time', 'anytime')
        
        if preferred_time == 'anytime' or not preferred_time:
            time_score = 1.0
        elif preferred_time == 'morning' and 6 <= current_hour < 12:
            time_score = 1.0
        elif preferred_time == 'afternoon' and 12 <= current_hour < 18:
            time_score = 1.0
        elif preferred_time == 'evening' and 18 <= current_hour < 22:
            time_score = 1.0
        else:
            time_score = 0.3
        features.append(time_score)
        
        # 6. Availability status (0-1)
        if 'availability_status' not in donor or not donor['availability_status']:
            raise ValueError(f"Donor {donor.get('id', 'unknown')} missing required field: availability_status")
        availability = donor['availability_status']
        availability_score = AVAILABILITY_ENCODING.get(availability, 0) / 2.0
        features.append(availability_score)
        
        # 7. Emergency contact match (0-1)
        is_emergency = donor.get('emergency_contact', False)
        is_critical = urgency == 'critical' or urgency == 'emergency'
        emergency_score = 1.0 if (is_critical and is_emergency) else 0.5
        features.append(emergency_score)
        
        # 8. Days since last donation (normalized, 0-1)
        last_donation = donor.get('last_donation_date')
        if last_donation:
            try:
                last_date = datetime.strptime(str(last_donation)[:10], '%Y-%m-%d')
                days_since = (datetime.now() - last_date).days
                # Ideal: 56+ days, normalize to 0-1
                days_score = min(days_since / 56, 1.0)
            except:
                # If date parsing fails, assume eligible
                days_score = 1.0
        else:
            # No previous donation - fully eligible
            days_score = 1.0
        features.append(days_score)
        
        # 9. Units needed (normalized)
        units_needed = request.get('unitsNeeded', 1)
        units_score = min(units_needed / 5, 1.0)
        features.append(units_score)
        
        # 10. Blood type encoding (donor)
        donor_blood_encoded = BLOOD_TYPE_ENCODING.get(donor_blood, 0) / 7.0
        features.append(donor_blood_encoded)
        
        # 11. Blood type encoding (request)
        request_blood_encoded = BLOOD_TYPE_ENCODING.get(request_blood, 0) / 7.0
        features.append(request_blood_encoded)
        
        # 12. Same city bonus (0-1)
        donor_city = (donor.get('city') or '').lower()
        request_city = (request.get('location', {}).get('city') or '').lower()
        city_match = 1.0 if (donor_city and request_city and donor_city == request_city) else 0.0
        features.append(city_match)
        
        # 13. Weight factor (normalized, 50-100 kg range)
        weight = donor.get('weight')
        if weight:
            weight_score = min((weight - 50) / 50, 1.0) if weight >= 50 else 0
        else:
            weight_score = 0.7  # Neutral score if weight not provided
        features.append(weight_score)
        
        # 14. Medical conditions penalty (0-1)
        has_conditions = bool(donor.get('medical_conditions'))
        medical_score = 0.5 if has_conditions else 1.0
        features.append(medical_score)
        
        # 15. Age factor (if available, 18-60 ideal range)
        dob = donor.get('date_of_birth')
        if not dob:
            raise ValueError(f"Donor {donor.get('id', 'unknown')} missing required field: date_of_birth")
        
        try:
            birth_date = datetime.strptime(str(dob)[:10], '%Y-%m-%d')
            age = (datetime.now() - birth_date).days / 365.25
            # Ideal age: 18-60
            if 18 <= age <= 60:
                age_score = 1.0
            elif age < 18:
                age_score = 0.0
            else:
                age_score = max(0, 1 - (age - 60) / 20)
        except Exception as e:
            raise ValueError(f"Donor {donor.get('id', 'unknown')} has invalid date_of_birth format: {dob}")
        
        features.append(age_score)
        
        return np.array(features).reshape(1, -1)
    
    def predict_match_score(self, request, donor):
        """Predict match score for a single donor-request pair"""
        features = self.extract_features(request, donor)
        score = self.model.predict(features)[0]
        # Convert to 0-100 scale
        return float(min(max(score * 100, 0), 100))
    
    def rank_donors(self, request, donors):
        """Rank all donors for a request using ML model"""
        matches = []
        
        for donor in donors:
            # Basic eligibility check
            donor_blood = donor.get('blood_type', 'O+')
            request_blood = request.get('bloodType', 'O+')
            
            # Check blood compatibility
            if request_blood not in BLOOD_COMPATIBILITY:
                continue
            
            compatible_types = BLOOD_COMPATIBILITY[request_blood]
            if donor_blood not in compatible_types:
                continue
            
            # Check availability
            if donor.get('availability_status') != 'available':
                continue
            
            # Check eligibility (56 days since last donation)
            last_donation = donor.get('last_donation_date')
            if last_donation:
                try:
                    last_date = datetime.strptime(str(last_donation)[:10], '%Y-%m-%d')
                    days_since = (datetime.now() - last_date).days
                    if days_since < 56:
                        continue
                except:
                    pass
            
            # Calculate distance
            request_coords = request.get('location', {}).get('coordinates', [0, 0])
            donor_coords = donor.get('location', {}).get('coordinates', [0, 0])
            
            if len(request_coords) == 2 and len(donor_coords) == 2:
                distance = self.calculate_distance(request_coords, donor_coords)
                max_distance = donor.get('max_travel_distance', 50)
                
                if distance > max_distance:
                    continue
            else:
                distance = 0
            
            # Predict match score using ML
            match_score = self.predict_match_score(request, donor)
            
            # Estimate response time
            urgency = request.get('urgency', 'routine')
            if urgency == 'critical':
                response_time = 15 + distance * 2
            elif urgency == 'urgent':
                response_time = 30 + distance * 3
            else:
                response_time = 60 + distance * 5
            
            matches.append({
                'donor': donor,
                'matchScore': round(match_score, 2),
                'distance': round(distance, 1),
                'compatibilityReason': 'Exact match' if donor_blood == request_blood else 'Compatible',
                'estimatedResponseTime': round(response_time),
                'mlPredicted': True
            })
        
        # Sort by match score (descending)
        matches.sort(key=lambda x: x['matchScore'], reverse=True)
        
        return matches


def main():
    """Main function to process matching request"""
    try:
        # Read input from stdin
        input_data = sys.stdin.read()
        data = json.loads(input_data)
        
        request = data.get('request', {})
        donors = data.get('donors', [])
        
        if not request or not donors:
            print(json.dumps({
                'success': False,
                'error': 'Missing request or donors data'
            }))
            return
        
        # Initialize model
        model = BloodMatchingModel()
        
        # Rank donors
        matches = model.rank_donors(request, donors)
        
        # Return results
        result = {
            'success': True,
            'matches': matches,
            'totalEligible': len(matches),
            'modelVersion': 'lightgbm-v1.0',
            'features': 15
        }
        
        print(json.dumps(result))
        
    except Exception as e:
        print(json.dumps({
            'success': False,
            'error': str(e)
        }), file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
