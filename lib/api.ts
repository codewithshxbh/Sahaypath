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
  role: 'user' | 'hospital' | 'admin'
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
  district?: string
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
  city?: string
  district?: string
  state?: string
  pincode?: string
  latitude?: number
  longitude?: number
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
  hospital_name?: string
  hospital_address?: string
  hospital_city?: string
  location?: string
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

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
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
      role: backendResponse.data.userType as 'user' | 'hospital',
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
      role: backendResponse.data.userType as 'user' | 'hospital',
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

  async updateAvailability(status: 'available' | 'busy' | 'unavailable'): Promise<any> {
    return this.request('/profile/availability', {
      method: 'PUT',
      body: JSON.stringify({ status }),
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
      if (bloodType) params.append('blood_type', bloodType)
      if (location) params.append('location', location)
      
      const queryString = params.toString()
      const response = await this.request<{success: boolean, data: {donors: DonorProfile[]}}>(`/donors/available${queryString ? `?${queryString}` : ''}`)
      return response.data?.donors || []
    } catch (error) {
      console.warn('Available donors endpoint not available, returning empty array')
      return []
    }
  }

  // Hospital endpoints
  async getHospitalProfile(): Promise<HospitalProfile> {
    const response = await this.request<{success: boolean; data: HospitalProfile}>('/hospitals/profile')
    return response.data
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

  async getDonationRequests(): Promise<DonationRequest[]> {
    const response = await this.request<{ success: boolean; data: DonationRequest[]; total: number }>('/requests')
    return response.data || []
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

  // Hospital-specific request management
  async getHospitalPendingRequests(): Promise<any[]> {
    try {
      const response = await this.request<any>('/hospitals/requests/pending')
      return response.requests || response.data || response || []
    } catch (error) {
      console.warn('Hospital pending requests endpoint not available, returning empty array')
      return []
    }
  }

  async getHospitalAcceptedRequests(): Promise<any[]> {
    try {
      return this.request<any[]>('/hospitals/requests/accepted')
    } catch (error) {
      console.warn('Hospital accepted requests endpoint not available, returning empty array')
      return []
    }
  }

  async getHospitalNeedyRequests(): Promise<any[]> {
    try {
      return this.request<any[]>('/hospitals/requests/needy')
    } catch (error) {
      console.warn('Hospital needy requests endpoint not available, returning empty array')
      return []
    }
  }

  async getHospitalCompletedRequests(): Promise<any[]> {
    try {
      return this.request<any[]>('/hospitals/requests/completed')
    } catch (error) {
      console.warn('Hospital completed requests endpoint not available, returning empty array')
      return []
    }
  }

  async acceptDonationRequest(requestId: string): Promise<any> {
    return this.request(`/hospitals/requests/${requestId}/accept`, {
      method: 'POST',
    })
  }

  async rejectDonationRequest(requestId: string): Promise<any> {
    return this.request(`/hospitals/requests/${requestId}/reject`, {
      method: 'POST',
    })
  }

  async assignDonorToRequest(requestId: string, donorId: string): Promise<any> {
    return this.request(`/hospitals/requests/assign-donor`, {
      method: 'POST',
      body: JSON.stringify({ requestId, donorId }),
    })
  }

  async scheduleAppointment(requestId: string, donorId: string, appointmentDate: string, appointmentTime: string, notes?: string): Promise<any> {
    return this.request(`/hospitals/appointments/schedule`, {
      method: 'POST',
      body: JSON.stringify({ requestId, donorId, appointmentDate, appointmentTime, notes }),
    })
  }

  // Get appointments for donors
  async getDonorAppointments(): Promise<any[]> {
    try {
      const response = await this.request<any>('/donors/appointments')
      return response.appointments || response.data || []
    } catch (error) {
      console.warn('Donor appointments endpoint not available, returning empty array')
      return []
    }
  }

  // Get appointments for requesters
  async getRequesterAppointments(): Promise<any[]> {
    try {
      const response = await this.request<any>('/requests/appointments')
      return response.appointments || response.data || []
    } catch (error) {
      console.warn('Requester appointments endpoint not available, returning empty array')
      return []
    }
  }

  async assignHospitalForDonation(needyRequestId: string, donorId: string): Promise<any> {
    return this.request(`/hospitals/assign`, {
      method: 'POST',
      body: JSON.stringify({ needyRequestId, donorId }),
    })
  }



  // Get all hospitals for selection in forms
  async getHospitals(): Promise<any[]> {
    try {
      const response = await this.request<any>('/hospitals')
      return response.data || []
    } catch (error) {
      console.error('Get hospitals error:', error)
      throw error
    }
  }

  // Get all donors
  async getDonors(): Promise<any[]> {
    try {
      const response = await this.request<any>('/donors')
      return response.data || []
    } catch (error) {
      console.error('Get donors error:', error)
      throw error
    }
  }

  // Get current user verification status
  async getCurrentUserVerificationStatus(): Promise<any> {
    try {
      const response = await this.request<any>('/verification/user/status')
      return response.data || {}
    } catch (error) {
      console.error('Get verification status error:', error)
      throw error
    }
  }

  // Upload document for verification
  async uploadDocument(file: File, docType: string): Promise<any> {
    try {
      console.log('🔍 API: Starting upload...', { fileName: file.name, docType, fileSize: file.size })
      
      const formData = new FormData()
      formData.append('document', file)
      formData.append('docType', docType)

      console.log('📡 API: Making request to:', `${this.baseURL}/api/verification/upload`)
      console.log('🔑 API: Using token:', this.token ? 'Present' : 'Missing')
      
      const headers: any = {}
      if (this.token) {
        headers.Authorization = `Bearer ${this.token}`
      }
      
      const response = await fetch(`${this.baseURL}/api/verification/upload`, {
        method: 'POST',
        headers,
        body: formData
      })

      console.log('📥 API: Response status:', response.status, response.statusText)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ API: Error response:', errorText)
        throw new Error(`Upload failed: ${response.status} ${response.statusText} - ${errorText}`)
      }

      const result = await response.json()
      console.log('✅ API: Upload successful:', result)
      return result
    } catch (error) {
      console.error('❌ API: Document upload error:', error)
      throw error
    }
  }

  // Get verification status by ID
  async getVerificationStatus(verificationId: string): Promise<any> {
    try {
      const response = await this.request<any>(`/verification/${verificationId}`)
      return response.data
    } catch (error) {
      console.error('Get verification by ID error:', error)
      throw error
    }
  }

  // Health check
  async healthCheck(): Promise<{ status: string; database: string }> {
    return this.request<{ status: string; database: string }>('/health')
  }

  // Admin API methods
  async getAdminStats(): Promise<any> {
    try {
      const response = await this.request<any>('/admin/stats')
      return response.data || {}
    } catch (error) {
      console.error('Get admin stats error:', error)
      throw error
    }
  }

  async getAdminVerifications(filters: { status?: string; limit?: number; offset?: number } = {}): Promise<any[]> {
    try {
      const params = new URLSearchParams()
      if (filters.status) params.append('status', filters.status)
      if (filters.limit) params.append('limit', filters.limit.toString())
      if (filters.offset) params.append('offset', filters.offset.toString())
      
      const response = await this.request<any>(`/admin/verifications?${params.toString()}`)
      return response.data || []
    } catch (error) {
      console.error('Get admin verifications error:', error)
      throw error
    }
  }

  async updateVerificationStatus(verificationId: string, status: 'verified' | 'rejected', rejectionReason?: string): Promise<any> {
    try {
      const response = await this.request<any>(`/admin/verifications/${verificationId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, rejectionReason })
      })
      return response
    } catch (error) {
      console.error('Update verification status error:', error)
      throw error
    }
  }

  async getAdminUsers(filters: { role?: string; status?: string; limit?: number; offset?: number } = {}): Promise<any[]> {
    try {
      const params = new URLSearchParams()
      if (filters.role) params.append('role', filters.role)
      if (filters.status) params.append('status', filters.status)
      if (filters.limit) params.append('limit', filters.limit.toString())
      if (filters.offset) params.append('offset', filters.offset.toString())
      
      const response = await this.request<any>(`/admin/users?${params.toString()}`)
      return response.data || []
    } catch (error) {
      console.error('Get admin users error:', error)
      throw error
    }
  }

  async getVerificationDetails(verificationId: string): Promise<any> {
    try {
      const response = await this.request<any>(`/admin/verifications/${verificationId}`)
      return response.data || {}
    } catch (error) {
      console.error('Get verification details error:', error)
      throw error
    }
  }

  async sendUserMessage(userId: string, message: string, subject: string): Promise<any> {
    try {
      const response = await this.request<any>(`/admin/users/${userId}/message`, {
        method: 'POST',
        body: JSON.stringify({ message, subject })
      })
      return response
    } catch (error) {
      console.error('Send user message error:', error)
      throw error
    }
  }

  async updateUserStatus(userId: string, isActive: boolean): Promise<any> {
    try {
      const response = await this.request<any>(`/admin/users/${userId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ isActive })
      })
      return response
    } catch (error) {
      console.error('Update user status error:', error)
      throw error
    }
  }

  // ML Matching endpoint
  async findMatchingDonors(requestData: any, donors: any[]): Promise<any> {
    try {
      const response = await this.request<any>('/matching/ml', {
        method: 'POST',
        body: JSON.stringify({ request: requestData, donors })
      })
      return response
    } catch (error) {
      console.error('ML matching error:', error)
      throw error
    }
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
      user: '/dashboard',
      hospital: '/dashboard/hospital',
      admin: '/admin'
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

// Get all hospitals for selection in forms
export const getHospitals = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/hospitals`)
    const data = await response.json()
    
    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch hospitals')
    }
    
    return data.data || []
  } catch (error) {
    console.error('Get hospitals error:', error)
    throw error
  }
}

// New workflow APIs

// Recipient APIs
export const getNearbyHospitals = async (city: string, district: string, state: string, bloodType?: string) => {
  const params = new URLSearchParams({ city, district, state })
  if (bloodType) params.append('bloodType', bloodType)
  
  const response = await api.request(`/recipients/nearby-hospitals?${params.toString()}`) as any
  return response.hospitals || []
}

export const createRecipientRequest = async (requestData: any) => {
  const response = await api.request('/recipients/requests', {
    method: 'POST',
    body: JSON.stringify(requestData),
  }) as any
  return response
}

export const getMyRequests = async () => {
  const response = await api.request('/recipients/my-requests')
  return response.requests || []
}

// Hospital workflow APIs
export const getHospitalPendingRequests = async () => {
  const response = await api.request('/hospitals/requests/pending-workflow')
  return response.requests || []
}

export const getAvailableDonorsForRequest = async (requestId: string) => {
  const response = await api.request(`/hospitals/requests/${requestId}/available-donors`)
  return response
}

export const assignDonorToRequest = async (requestId: string, donorId: string) => {
  return api.request('/hospitals/requests/assign-donor', {
    method: 'POST',
    body: JSON.stringify({ requestId, donorId }),
  })
}

export const makeRequestPublic = async (requestId: string) => {
  return api.request('/hospitals/requests/make-public', {
    method: 'POST',
    body: JSON.stringify({ requestId }),
  })
}

export const scheduleDonation = async (requestId: string, donorId: string, date: string, time: string) => {
  return api.request('/hospitals/requests/schedule', {
    method: 'POST',
    body: JSON.stringify({ requestId, donorId, date, time }),
  })
}

// Donor workflow APIs
export const getPublicRequests = async () => {
  const response = await api.request('/donors/requests/public')
  return response.requests || []
}

export const volunteerForRequest = async (requestId: string, preferredDate?: string, preferredTime?: string, notes?: string) => {
  return api.request('/donors/requests/volunteer', {
    method: 'POST',
    body: JSON.stringify({ requestId, preferredDate, preferredTime, notes }),
  })
}

export const getMyDonationRequests = async () => {
  const response = await api.request('/donors/requests/my-donations')
  return response.requests || []
}