"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Heart, MapPin, Clock, Users, Calendar, Loader2, AlertCircle, UserCheck, Shield, Eye, EyeOff, Plus } from "lucide-react"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { api, handleApiError } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"

interface Donor {
  id: string
  first_name: string
  last_name: string
  blood_type: string
  city: string
  state: string
  phone?: string
  email?: string
  last_donation_date?: string
  total_donations: number
  is_available: boolean
  verification_status?: string
}

interface Hospital {
  id: string
  hospital_name: string
  city: string
}

export default function DonorsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [donors, setDonors] = useState<Donor[]>([])
  const [hospitals, setHospitals] = useState<Hospital[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Redirect hospital users to their dashboard
  useEffect(() => {
    if (user?.role === 'hospital') {
      window.location.href = '/dashboard/hospital'
    }
  }, [user])
  const [isClaimDialogOpen, setIsClaimDialogOpen] = useState(false)
  const [selectedDonor, setSelectedDonor] = useState<Donor | null>(null)
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false)
  const [userVerificationStatus, setUserVerificationStatus] = useState<string>('unverified')
  const [showMeAsDonor, setShowMeAsDonor] = useState(false)
  
  // Claim form data
  const [claimForm, setClaimForm] = useState({
    preferredDate: '',
    preferredTime: '',
    preferredHospitalId: '',
    bloodUnits: '1',
    patientName: '',
    urgency: 'medium'
  })

  useEffect(() => {
    loadData()
  }, [])

  // Load user's visibility state from database when user is available
  useEffect(() => {
    if (user) {
      loadUserVisibilityState()
    }
  }, [user])

  // Load user's visibility state from database
  const loadUserVisibilityState = async () => {
    if (!user) return
    
    try {
      // Use auth_token (same as api.ts)
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token')
      if (!token) return

      const API_BASE_URL = process.env.NODE_ENV === 'production' 
        ? 'https://your-production-api.com' 
        : 'http://localhost:5000'

      const response = await fetch(`${API_BASE_URL}/api/donors/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        if (data.success && data.data) {
          const isVisible = data.data.is_visible_in_list === 1
          setShowMeAsDonor(isVisible)
          localStorage.setItem('showMeAsDonor', isVisible.toString())
        }
      }
    } catch (error) {
      console.log('Could not load visibility state from database:', error)
      // Fall back to localStorage
      const savedToggleState = localStorage.getItem('showMeAsDonor')
      if (savedToggleState === 'true') {
        setShowMeAsDonor(true)
      }
    }
  }

  // Check verification status when user changes
  useEffect(() => {
    if (user) {
      console.log('🔍 Checking verification status for user:', user.email)
      checkUserVerificationStatus().then(status => {
        console.log('✅ Verification status received:', status)
        setUserVerificationStatus(status)
      }).catch(error => {
        console.error('❌ Verification status check failed:', error)
        setUserVerificationStatus('unverified')
      })
    } else {
      setUserVerificationStatus('unverified')
    }
  }, [user])

  // Filter donors based on toggle state and current user
  const filteredDonors = donors.filter(donor => {
    // Always show other donors
    if (!user || donor.email !== user.email) {
      return true
    }
    
    // For current user, only show if toggle is enabled and verified
    return showMeAsDonor && userVerificationStatus === 'verified'
  })

  // Show notification when visibility changes for current user
  useEffect(() => {
    if (!user) return
    
    // Check if current user is in the donors list
    const currentUserDonor = donors.find(donor => donor.email === user.email)
    if (!currentUserDonor) return
    
    // Only show feedback after initial load (when we have loaded donors)
    if (donors.length > 0) {
      const isVisibleInList = filteredDonors.some(donor => donor.email === user.email)
      
      if (showMeAsDonor && userVerificationStatus === 'verified' && isVisibleInList) {
        console.log('✅ User is now visible in donors list')
      } else if (!showMeAsDonor && !isVisibleInList) {
        console.log('👻 User is now hidden from donors list')
      }
    }
  }, [showMeAsDonor, filteredDonors, user, donors, userVerificationStatus])

  // Handle toggle change
  const handleToggleVisibility = async (checked: boolean) => {
    console.log('🔄 Toggle clicked:', checked, 'User:', user?.email, 'Verification:', userVerificationStatus)
    
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to manage your donor visibility.",
        variant: "destructive"
      })
      return
    }

    try {
      console.log('✅ Updating visibility to:', checked)
      
      // Get token using the same method as api.ts
      const getAuthToken = () => {
        if (typeof window !== 'undefined') {
          // Try both 'auth_token' (used by api.ts) and 'token' for compatibility
          return localStorage.getItem('auth_token') || localStorage.getItem('token')
        }
        return null
      }
      
      const token = getAuthToken()
      console.log('🎫 Token from localStorage:', token ? `${token.substring(0, 20)}... (length: ${token.length})` : 'NULL')
      
      if (!token || token === 'null' || token === 'undefined') {
        toast({
          title: "Session Error",
          description: "Authentication token not found. Please refresh the page or log in again.",
          variant: "destructive"
        })
        return
      }
      
      const API_BASE_URL = process.env.NODE_ENV === 'production' 
        ? 'https://your-production-api.com' 
        : 'http://localhost:5000'
      
      console.log('📡 Calling API:', `${API_BASE_URL}/api/donors/visibility`)
      console.log('📡 Token length being sent:', token.length)
      
      // Call API to update visibility in database
      const response = await fetch(`${API_BASE_URL}/api/donors/visibility`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isVisible: checked })
      })

      console.log('API Response status:', response.status)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('API Error:', errorText)
        console.error('Response status:', response.status)
        console.error('Token used:', token ? `${token.substring(0, 30)}...` : 'NULL')
        
        // If token is invalid, show error but don't redirect immediately
        if (response.status === 401) {
          toast({
            title: "Authentication Error",
            description: `Token issue detected. Please check console. Error: ${errorText}`,
            variant: "destructive"
          })
          return
        }
        
        throw new Error(`API returned ${response.status}: ${errorText}`)
      }

      const data = await response.json()
      console.log('API Response data:', data)

      if (data.success) {
        setShowMeAsDonor(checked)
        localStorage.setItem('showMeAsDonor', checked.toString())
        
        // Reload donors list to reflect the change
        await loadData()
        
        toast({
          title: checked ? "Now Visible as Donor" : "Hidden from Donor List",
          description: checked 
            ? "You are now visible in the available donors list." 
            : "You are no longer visible in the available donors list.",
        })
      } else {
        throw new Error(data.message || 'Failed to update visibility')
      }
    } catch (error) {
      console.error('Failed to update visibility:', error)
      toast({
        title: "Update Failed",
        description: error instanceof Error ? error.message : "Failed to update your visibility settings. Please try again.",
        variant: "destructive"
      })
    }
  }

  const loadData = async () => {
    try {
      setIsLoading(true)
      console.log('🔍 Loading all available donors...')
      
      // Load donors and hospitals in parallel
      const [donorsData, hospitalsData] = await Promise.all([
        api.getDonors(),
        api.getHospitals()
      ])
      
      console.log('✅ Received donors:', donorsData?.length || 0, donorsData)
      console.log('✅ Received hospitals:', hospitalsData?.length || 0, hospitalsData)
      
      setDonors(Array.isArray(donorsData) ? donorsData : [])
      setHospitals(Array.isArray(hospitalsData) ? hospitalsData : [])
    } catch (error) {
      console.error("❌ Failed to load data:", error)
      handleApiError(error as Error, "Failed to load donors.")
      setDonors([])
      setHospitals([])
    } finally {
      setIsLoading(false)
    }
  }

  const checkUserVerificationStatus = async () => {
    try {
      const response = await api.getCurrentUserVerificationStatus()
      console.log('📋 Full verification response:', response)
      
      // Check if any verification type is verified
      const hasVerifiedDocument = Object.values(response).some(
        (verification: any) => verification?.verification_status === 'verified'
      )
      
      if (hasVerifiedDocument) {
        return 'verified'
      }
      
      // Check if any verification is pending
      const hasPendingDocument = Object.values(response).some(
        (verification: any) => verification?.verification_status === 'pending'
      )
      
      return hasPendingDocument ? 'pending' : 'unverified'
    } catch (error) {
      console.error('Error checking verification status:', error)
      return 'unverified'
    }
  }

  const handleClaimDonor = (donor: Donor) => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to claim a donor.",
        variant: "destructive"
      })
      return
    }
    
    setSelectedDonor(donor)
    setClaimForm({
      preferredDate: '',
      preferredTime: '',
      preferredHospitalId: '',
      bloodUnits: '1',
      patientName: '',
      urgency: 'medium'
    })
    setIsClaimDialogOpen(true)
  }

  const submitClaim = async () => {
    if (!selectedDonor || !user) return

    // Validate form
    if (!claimForm.preferredDate || !claimForm.preferredTime || !claimForm.preferredHospitalId || !claimForm.patientName) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive"
      })
      return
    }

    if (userVerificationStatus !== 'verified') {
      toast({
        title: "Verification Required",
        description: "Only verified users can claim donors. Please complete your verification first.",
        variant: "destructive"
      })
      return
    }

    try {
      setIsSubmittingClaim(true)
      
      const response = await fetch(`/api/bookings/needy-claim/${selectedDonor.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(claimForm)
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Claim Submitted",
          description: "Your claim has been submitted. The donor will be notified to accept the request.",
        })
        setIsClaimDialogOpen(false)
        setSelectedDonor(null)
      } else {
        throw new Error(data.message || 'Failed to submit claim')
      }

    } catch (error) {
      console.error('Claim submission error:', error)
      toast({
        title: "Claim Failed",
        description: error instanceof Error ? error.message : "Failed to submit claim. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsSubmittingClaim(false)
    }
  }

  const getAvailabilityBadge = (donor: Donor) => {
    if (!donor.is_available) {
      return <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">Unavailable</span>
    }
    
    if (donor.last_donation_date) {
      const lastDonation = new Date(donor.last_donation_date)
      const daysSince = Math.floor((new Date().getTime() - lastDonation.getTime()) / (1000 * 60 * 60 * 24))
      
      if (daysSince < 56) { // 8 weeks minimum gap
        return <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full">Recently Donated</span>
      }
    }
    
    return <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">Available</span>
  }

  const getVerificationBadge = (status?: string) => {
    switch (status) {
      case 'verified':
        return (
          <div className="flex items-center gap-1 text-green-700">
            <Shield className="h-3 w-3" />
            <span className="text-xs font-medium">Verified</span>
          </div>
        )
      case 'pending':
        return (
          <div className="flex items-center gap-1 text-yellow-700">
            <Clock className="h-3 w-3" />
            <span className="text-xs font-medium">Pending</span>
          </div>
        )
      default:
        return (
          <div className="flex items-center gap-1 text-gray-500">
            <AlertCircle className="h-3 w-3" />
            <span className="text-xs font-medium">Unverified</span>
          </div>
        )
    }
  }
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Header Section */}
      <section className="py-12 px-6 bg-gray-50">
        <div className="container mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Available Donors</h1>
              <p className="text-xl text-gray-600">Find blood donors in Greater Noida area</p>
              {!user && (
                <p className="text-sm text-orange-600 mt-2">
                  <AlertCircle className="h-4 w-4 inline mr-1" />
                  Login and verify your account to claim donors
                </p>
              )}
              {user && userVerificationStatus !== 'verified' && (
                <p className="text-sm text-orange-600 mt-2">
                  <AlertCircle className="h-4 w-4 inline mr-1" />
                  Complete verification to claim donors
                </p>
              )}
            </div>
            
            {/* Donor Visibility Toggle and Actions */}
            {user && user.role !== 'hospital' && (
              <div className="flex items-center space-x-4 p-4 bg-white rounded-lg border-2 border-gray-400 shadow-md">
                <div className="flex items-center space-x-3">
                  {showMeAsDonor ? (
                    <Eye className="h-5 w-5 text-green-600" />
                  ) : (
                    <EyeOff className="h-5 w-5 text-gray-500" />
                  )}
                  <div>
                    <Label htmlFor="donor-visibility" className="text-sm font-semibold text-gray-900 cursor-pointer">
                      Show me as available donor
                    </Label>
                    <p className="text-xs text-gray-700 mt-1">
                      Toggle your visibility in the donor list
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleToggleVisibility(!showMeAsDonor)}
                  disabled={!user}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                    showMeAsDonor ? 'bg-green-600' : 'bg-gray-400'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-md ${
                      showMeAsDonor ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            )}
          </div>
          
          {/* Donors Grid */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            {isLoading ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600">Loading donors...</span>
              </div>
            ) : filteredDonors.length === 0 ? (
              <div className="text-center py-12">
                <Users className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Donors Available</h3>
                <p className="text-gray-600">
                  {donors.length === 0 
                    ? "There are no registered donors at the moment."
                    : "No donors are currently visible. Enable your donor visibility to appear in the list."
                  }
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredDonors.map((donor) => (
                  <Card key={donor.id} className="shadow-sm hover:shadow-md transition-shadow bg-white border-l-4 border-l-red-500">
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-lg text-gray-900">
                            {donor.first_name} {donor.last_name}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-2xl font-bold text-red-600">
                              {donor.blood_type}
                            </span>
                            {getVerificationBadge(donor.verification_status)}
                          </div>
                        </div>
                        {getAvailabilityBadge(donor)}
                      </div>
                      
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-gray-600">
                          <MapPin className="h-4 w-4" />
                          <span className="text-sm">{donor.city}, {donor.state}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Heart className="h-4 w-4" />
                          <span className="text-sm">{donor.total_donations} donations</span>
                        </div>
                        {donor.last_donation_date && (
                          <div className="flex items-center gap-2 text-gray-600">
                            <Calendar className="h-4 w-4" />
                            <span className="text-sm">
                              Last: {new Date(donor.last_donation_date).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                      </div>

                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Claim Dialog */}
      <Dialog open={isClaimDialogOpen} onOpenChange={setIsClaimDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Claim Donor</DialogTitle>
            <DialogDescription>
              Fill in the details to claim {selectedDonor?.first_name} {selectedDonor?.last_name} ({selectedDonor?.blood_type})
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="patientName">Patient Name *</Label>
              <Input
                id="patientName"
                value={claimForm.patientName}
                onChange={(e) => setClaimForm({...claimForm, patientName: e.target.value})}
                placeholder="Patient requiring blood"
              />
            </div>

            <div>
              <Label htmlFor="bloodUnits">Blood Units Needed *</Label>
              <Select value={claimForm.bloodUnits} onValueChange={(value) => setClaimForm({...claimForm, bloodUnits: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select units" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 Unit</SelectItem>
                  <SelectItem value="2">2 Units</SelectItem>
                  <SelectItem value="3">3 Units</SelectItem>
                  <SelectItem value="4">4 Units</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="urgency">Urgency Level</Label>
              <Select value={claimForm.urgency} onValueChange={(value) => setClaimForm({...claimForm, urgency: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select urgency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="hospital">Preferred Hospital *</Label>
              <Select value={claimForm.preferredHospitalId} onValueChange={(value) => setClaimForm({...claimForm, preferredHospitalId: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select hospital" />
                </SelectTrigger>
                <SelectContent>
                  {hospitals.map((hospital) => (
                    <SelectItem key={hospital.id} value={hospital.id}>
                      {hospital.hospital_name} - {hospital.city}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="preferredDate">Preferred Date *</Label>
                <Input
                  id="preferredDate"
                  type="date"
                  value={claimForm.preferredDate}
                  onChange={(e) => setClaimForm({...claimForm, preferredDate: e.target.value})}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <Label htmlFor="preferredTime">Preferred Time *</Label>
                <Input
                  id="preferredTime"
                  type="time"
                  value={claimForm.preferredTime}
                  onChange={(e) => setClaimForm({...claimForm, preferredTime: e.target.value})}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2 mt-6">
            <Button variant="outline" className="flex-1" onClick={() => setIsClaimDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              className="flex-1" 
              onClick={submitClaim}
              disabled={isSubmittingClaim}
            >
              {isSubmittingClaim ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Claim"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
