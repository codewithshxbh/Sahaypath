// LightGBM-powered ML matching algorithm for सहायPath
export interface DonationRequest {
  id: string
  bloodType: string
  urgency: "critical" | "urgent" | "moderate" | "routine"
  location: {
    coordinates: [number, number]
    city: string
    district?: string
    state?: string
    pincode?: string
  }
  unitsNeeded: number
  requiredBy: string
}

export interface Donor {
  id: string
  bloodType: string
  location: {
    coordinates: [number, number]
    city: string
    district?: string
    state?: string
    pincode?: string
  }
  availability: "available" | "busy" | "unavailable"
  lastDonation: string
  totalDonations: number
  emergencyContact: boolean
  maxTravelDistance: number
  preferredTime: string
}

export interface MatchResult {
  donor: Donor
  matchScore: number
  distance: number
  compatibilityReason: string
  estimatedResponseTime: number
  mlPredicted?: boolean
}

// Blood type compatibility matrix
const BLOOD_COMPATIBILITY = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"],
}

// Calculate distance between two coordinates (Haversine formula)
function calculateDistance(coord1: [number, number], coord2: [number, number]): number {
  const R = 6371 // Earth's radius in kilometers
  const dLat = ((coord2[0] - coord1[0]) * Math.PI) / 180
  const dLon = ((coord2[1] - coord1[1]) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coord1[0] * Math.PI) / 180) *
      Math.cos((coord2[0] * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * LightGBM ML-powered matching algorithm
 * Uses a trained gradient boosting model for optimal donor ranking
 * Falls back to rule-based if ML service unavailable
 */
export async function findOptimalMatchesML(request: DonationRequest, donors: Donor[]): Promise<MatchResult[]> {
  try {
    // Call backend ML service
    const response = await fetch('/api/matching/ml', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
      },
      body: JSON.stringify({ request, donors })
    })

    if (!response.ok) {
      throw new Error('ML service unavailable')
    }

    const data = await response.json()
    
    if (data.success && data.matches) {
      console.log('✅ Using LightGBM ML predictions')
      return data.matches
    }
    
    throw new Error('Invalid ML response')
  } catch (error) {
    console.warn('⚠️ ML matching failed, falling back to rule-based:', error)
    return findOptimalMatchesRuleBased(request, donors)
  }
}

/**
 * Rule-based matching algorithm (fallback)
 * Used when ML service is unavailable
 */
export function findOptimalMatchesRuleBased(request: DonationRequest, donors: Donor[]): MatchResult[] {
  const compatibleBloodTypes = BLOOD_COMPATIBILITY[request.bloodType as keyof typeof BLOOD_COMPATIBILITY] || []

  const matches = donors
    .filter((donor) => {
      // Basic eligibility checks
      const isCompatible = compatibleBloodTypes.includes(donor.bloodType)
      const isAvailable = donor.availability === "available"
      const distance = calculateDistance(request.location.coordinates, donor.location.coordinates)
      const isWithinRange = distance <= donor.maxTravelDistance

      // Check if donor is eligible to donate (8 weeks since last donation)
      const daysSinceLastDonation = Math.floor(
        (new Date().getTime() - new Date(donor.lastDonation).getTime()) / (1000 * 60 * 60 * 24),
      )
      const isEligibleToDonate = daysSinceLastDonation >= 56

      return isCompatible && isAvailable && isWithinRange && isEligibleToDonate
    })
    .map((donor) => {
      const distance = calculateDistance(request.location.coordinates, donor.location.coordinates)
      let matchScore = 0

      // Blood type compatibility score (30 points max)
      if (donor.bloodType === request.bloodType) {
        matchScore += 30 // Exact match
      } else {
        matchScore += 20 // Compatible but not exact
      }

      // Distance score (25 points max)
      const maxDistance = 50 // km
      const distanceScore = Math.max(0, 25 - (distance / maxDistance) * 25)
      matchScore += distanceScore

      // Urgency and emergency contact score (25 points max)
      if (request.urgency === "critical") {
        if (donor.emergencyContact) {
          matchScore += 25
        } else {
          matchScore += 10
        }
      } else if (request.urgency === "urgent") {
        matchScore += 15
      } else {
        matchScore += 10
      }

      // Experience score (15 points max)
      const experienceScore = Math.min(donor.totalDonations * 1.5, 15)
      matchScore += experienceScore

      // Availability and response time score (5 points max)
      const currentHour = new Date().getHours()
      let timeScore = 5

      if (donor.preferredTime === "morning" && currentHour >= 6 && currentHour < 12) {
        timeScore = 5
      } else if (donor.preferredTime === "afternoon" && currentHour >= 12 && currentHour < 18) {
        timeScore = 5
      } else if (donor.preferredTime === "evening" && currentHour >= 18 && currentHour < 22) {
        timeScore = 5
      } else {
        timeScore = 2
      }

      matchScore += timeScore

      // Estimate response time based on urgency and distance
      let estimatedResponseTime = 30 // base 30 minutes
      if (request.urgency === "critical") {
        estimatedResponseTime = 15 + distance * 2
      } else if (request.urgency === "urgent") {
        estimatedResponseTime = 30 + distance * 3
      } else {
        estimatedResponseTime = 60 + distance * 5
      }

      return {
        donor,
        matchScore: Math.min(matchScore, 100),
        distance: Math.round(distance * 10) / 10,
        compatibilityReason: donor.bloodType === request.bloodType ? "Exact blood type match" : "Compatible blood type",
        estimatedResponseTime: Math.round(estimatedResponseTime),
        mlPredicted: false
      }
    })
    .sort((a, b) => {
      // Primary sort by match score
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore
      }
      // Secondary sort by distance (closer is better)
      return a.distance - b.distance
    })

  return matches
}

// Export both ML and rule-based versions
// Default export uses ML with fallback
export const findOptimalMatches = findOptimalMatchesML

// Export rule-based for direct access if needed
export { findOptimalMatchesRuleBased as findOptimalMatchesLegacy }


// Real-time notification system
export function shouldSendEmergencyAlert(request: DonationRequest): boolean {
  if (request.urgency === "critical") {
    const hoursUntilRequired = (new Date(request.requiredBy).getTime() - new Date().getTime()) / (1000 * 60 * 60)
    return hoursUntilRequired <= 4 // Send emergency alert if needed within 4 hours
  }
  return false
}

// Batch matching for multiple requests
export function batchMatch(requests: DonationRequest[], donors: Donor[]): Map<string, MatchResult[]> {
  const results = new Map<string, MatchResult[]>()

  // Sort requests by urgency
  const sortedRequests = requests.sort((a, b) => {
    const urgencyOrder = { critical: 0, urgent: 1, moderate: 2, routine: 3 }
    return urgencyOrder[a.urgency] - urgencyOrder[b.urgency]
  })

  // Track donor assignments to avoid double-booking
  const assignedDonors = new Set<string>()

  for (const request of sortedRequests) {
    const availableDonors = donors.filter((donor) => !assignedDonors.has(donor.id))
    const matches = findOptimalMatches(request, availableDonors)

    results.set(request.id, matches)

    // For critical requests, reserve the top match
    if (request.urgency === "critical" && matches.length > 0) {
      assignedDonors.add(matches[0].donor.id)
    }
  }

  return results
}
