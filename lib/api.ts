import { toast } from "@/components/ui/use-toast"

const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://your-production-api.com' 
  : 'http://localhost:5000'

// Types for API responses
export interface User {
  id: number
  email: string
  name: string
  phone?: string
  role: 'donor' | 'recipient' | 'hospital' | 'ngo'
  created_at: string
}

export interface DonorProfile {
  id: number
  user_id: number
  first_name: string
  last_name: string
  date_of_birth: string
  gender: 'male' | 'female' | 'other'
  blood_type: string
  weight?: number
  aadhar_number?: string
  address?: string
  city?: string
  state?: string
  pincode?: string
  latitude?: number
  longitude?: number
  last_donation_date?: string
  total_donations: number
  max_travel_distance?: number
  preferred_time?: 'morning' | 'afternoon' | 'evening' | 'anytime'
  donation_types?: string[]
  medical_conditions?: string
  current_medications?: string
  availability_status: 'available' | 'busy' | 'unavailable'
}

export interface HospitalProfile {
  id: number
  user_id: number
  hospital_name: string
  registration_number: string
  license_number: string
  address: string
  contact_person: string
  contact_phone: string
  emergency_contact: string
  departments: string
  bed_capacity?: number
  blood_bank_license?: string
  verification_status: 'pending' | 'verified' | 'rejected'
}

export interface DonationRequest {
  id: number
  hospital_id: number
  patient_name: string
  patient_id?: string
  blood_type: string
  units_needed: number
  urgency_level: 'critical' | 'urgent' | 'routine'
  medical_reason: string
  required_by: string
  department: string
  doctor_name: string
  status: 'pending' | 'matched' | 'completed' | 'expired'
  created_at: string
}

export interface BloodInventory {
  id: number
  hospital_id: number
  blood_type: string
  units_available: number
  expiry_date: string
  last_updated: string
}

export interface AuthResponse {
  token: string
  user: User
  profile?: DonorProfile | HospitalProfile
}

// API utility class
class ApiClient {
  private baseURL: string
  private token: string | null

  constructor() {
    this.baseURL = API_BASE_URL
    this.token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    console.log('API Client initialized with baseURL:', this.baseURL)
  }

  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    }
    
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`
    }
    
    return headers
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      const errorMessage = errorData.message || `HTTP error! status: ${response.status}`
      
      if (response.status === 401) {
        this.clearAuth()
        // Don't redirect on auth pages to prevent refresh loop
        if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth/')) {
          window.location.href = '/auth/signin'
        }
      }
      
      throw new Error(errorMessage)
    }
    
    return response.json()
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    try {
      const fullUrl = `${this.baseURL}/api${endpoint}`
      console.log('Making API request to:', fullUrl)
      const response = await fetch(fullUrl, {
        ...options,
        headers: {
          ...this.getHeaders(),
          ...options.headers,
        },
      })
      
      return this.handleResponse<T>(response)
    } catch (error) {
      console.error('API request failed:', error)
      throw error
    }
  }

  // Auth methods
  setToken(token: string) {
    this.token = token
    if (typeof window !== 'undefined') {
      localStorage.setItem('auth_token', token)
    }
  }

  clearAuth() {
    this.token = null
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token')
      localStorage.removeItem('user_data')
    }
  }

  // Authentication endpoints
  async login(email: string, password: string, role: string): Promise<AuthResponse> {
    const backendResponse = await this.request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
    
    if (!backendResponse.success) {
      throw new Error(backendResponse.message || 'Login failed')
    }
    
    // Map backend response to frontend format
    const user: User = {
      id: backendResponse.data.userId,
      email: backendResponse.data.email,
      name: backendResponse.data.name || backendResponse.data.email.split('@')[0],
      role: backendResponse.data.userType as 'donor' | 'recipient' | 'hospital' | 'ngo',
      created_at: new Date().toISOString(),
      phone: backendResponse.data.phone
    }
    
    const response: AuthResponse = {
      token: backendResponse.data.token,
      user
    }
    
    this.setToken(response.token)
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('user_data', JSON.stringify(response.user))
    }
    
    return response
  }

  async register(userData: {
    name: string
    email: string
    password: string
    phone: string
    role: string
    profileData?: any
  }): Promise<AuthResponse> {
    const backendResponse = await this.request<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: userData.name,
        email: userData.email,
        password: userData.password,
        userType: userData.role,
        phone: userData.phone,
        ...userData.profileData
      }),
    })
    
    if (!backendResponse.success) {
      throw new Error(backendResponse.message || 'Registration failed')
    }
    
    // Map backend response to frontend format
    const user: User = {
      id: backendResponse.data.userId,
      email: backendResponse.data.email,
      name: userData.name,
      role: backendResponse.data.userType as 'donor' | 'recipient' | 'hospital' | 'ngo',
      created_at: new Date().toISOString(),
      phone: userData.phone
    }
    
    const response: AuthResponse = {
      token: backendResponse.data.token,
      user
    }
    
    this.setToken(response.token)
    
    if (typeof window !== 'undefined') {
      localStorage.setItem('user_data', JSON.stringify(response.user))
    }
    
    return response
  }

  async verifyToken(): Promise<User | null> {
    try {
      if (!this.token) {
        return null
      }
      const response = await this.request<{success: boolean; data: User}>('/auth/verify')
      return response.data
    } catch (error) {
      console.error('Token verification failed:', error)
      this.clearAuth()
      return null
    }
  }

  async logout(): Promise<void> {
    try {
      await this.request('/auth/logout', { method: 'POST' })
    } finally {
      this.clearAuth()
    }
  }

  // User profile endpoints
  async getUserProfile(): Promise<User> {
    return this.request<User>('/auth/profile')
  }

  async updateProfile(profileData: Partial<DonorProfile | HospitalProfile>): Promise<any> {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    })
  }

  // Donor endpoints
  async getDonorProfile(userId?: number): Promise<DonorProfile> {
    const endpoint = userId ? `/donors/profile/${userId}` : '/donors/profile'
    const response = await this.request<{success: boolean; data: DonorProfile}>(endpoint)
    return response.data
  }

  async updateDonorProfile(profileData: Partial<DonorProfile>): Promise<DonorProfile> {
    return this.request<DonorProfile>('/donors/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    })
  }

  async createDonorProfile(profileData: any): Promise<any> {
    return this.request('/donors/profile', {
      method: 'POST',
      body: JSON.stringify(profileData),
    })
  }

  async createRecipientProfile(profileData: any): Promise<any> {
    return this.request('/recipients/profile', {
      method: 'POST',
      body: JSON.stringify(profileData),
    })
  }

  async createDonationRequest(requestData: any): Promise<any> {
    return this.request('/requests/create', {
      method: 'POST',
      body: JSON.stringify(requestData),
    })
  }

  async getDonorHistory(): Promise<any[]> {
    return this.request<any[]>('/donors/history')
  }

  async getAvailableDonors(bloodType?: string, location?: string): Promise<DonorProfile[]> {
    try {
      const params = new URLSearchParams()
      if (bloodType) params.append('bloodType', bloodType)
      if (location) params.append('location', location)
      
      const queryString = params.toString()
      return this.request<DonorProfile[]>(`/donors/available${queryString ? `?${queryString}` : ''}`)
    } catch (error) {
      console.warn('Available donors endpoint not available, returning empty array')
      return []
    }
  }

  // Hospital endpoints
  async getHospitalProfile(): Promise<HospitalProfile> {
    return this.request<HospitalProfile>('/hospitals/profile')
  }

  async updateHospitalProfile(profileData: Partial<HospitalProfile>): Promise<HospitalProfile> {
    return this.request<HospitalProfile>('/hospitals/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    })
  }

  async getHospitalInventory(): Promise<BloodInventory[]> {
    return this.request<BloodInventory[]>('/hospitals/inventory')
  }

  async updateInventory(inventoryData: Partial<BloodInventory>): Promise<BloodInventory> {
    return this.request<BloodInventory>('/hospitals/inventory', {
      method: 'PUT',
      body: JSON.stringify(inventoryData),
    })
  }

  // Request endpoints
  async createDonationRequest(requestData: Partial<DonationRequest>): Promise<DonationRequest> {
    return this.request<DonationRequest>('/requests', {
      method: 'POST',
      body: JSON.stringify(requestData),
    })
  }

  async getDonationRequests(status?: string): Promise<DonationRequest[]> {
    const queryString = status ? `?status=${status}` : ''
    return this.request<DonationRequest[]>(`/requests${queryString}`)
  }

  async getDonationRequest(id: number): Promise<DonationRequest> {
    return this.request<DonationRequest>(`/requests/${id}`)
  }

  async updateDonationRequest(id: number, updates: Partial<DonationRequest>): Promise<DonationRequest> {
    return this.request<DonationRequest>(`/requests/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    })
  }

  async getMatchingDonors(requestId: number): Promise<any[]> {
    return this.request<any[]>(`/requests/${requestId}/matches`)
  }

  async getNearbyRequests(bloodType?: string, radius?: number): Promise<DonationRequest[]> {
    try {
      const params = new URLSearchParams()
      if (bloodType) params.append('bloodType', bloodType)
      if (radius) params.append('radius', radius.toString())
      
      const queryString = params.toString()
      return this.request<DonationRequest[]>(`/requests/nearby${queryString ? `?${queryString}` : ''}`)
    } catch (error) {
      console.warn('Nearby requests endpoint not available, returning empty array')
      return []
    }
  }

  // Auto-list user as available for help
  async autoListProfile(): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>('/profile/auto-list', {
      method: 'POST'
    })
  }

  // Health check
  async healthCheck(): Promise<{ status: string; database: string }> {
    return this.request<{ status: string; database: string }>('/health')
  }
}

// Create singleton instance
export const api = new ApiClient()

// Helper functions for common operations
export const authUtils = {
  isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false
    return !!localStorage.getItem('auth_token')
  },

  getCurrentUser(): User | null {
    if (typeof window === 'undefined') return null
    const userData = localStorage.getItem('user_data')
    return userData ? JSON.parse(userData) : null
  },

  getUserRole(): string | null {
    const user = this.getCurrentUser()
    return user?.role || null
  },

  redirectBasedOnRole(role: string): string {
    const roleRedirects = {
      donor: '/dashboard',
      recipient: '/dashboard/recipient',
      hospital: '/dashboard/hospital',
      ngo: '/dashboard/ngo'
    }
    return roleRedirects[role as keyof typeof roleRedirects] || '/dashboard'
  }
}

// Error handling utility
export const handleApiError = (error: Error, fallbackMessage = 'An error occurred') => {
  console.error('API Error:', error)
  
  try {
    const errorMessage = error?.message || fallbackMessage
    toast({
      title: "Error",
      description: errorMessage,
      variant: "destructive",
    })
  } catch (toastError) {
    console.error('Toast error:', toastError)
    // Fallback to alert if toast fails
    alert(error?.message || fallbackMessage)
  }
}

// Success message utility
export const showSuccessMessage = (message: string) => {
  try {
    toast({
      title: "Success",
      description: message,
      variant: "default",
    })
  } catch (toastError) {
    console.error('Toast error:', toastError)
    console.log('Success:', message)
  }
}