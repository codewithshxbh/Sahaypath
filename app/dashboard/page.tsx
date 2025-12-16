"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Heart, MapPin, Clock, User, Phone, Calendar, Loader2, AlertCircle, Plus, CheckCircle, XCircle, Hourglass } from "lucide-react"
import { useAuth, withAuth } from "@/lib/auth-context"
import { api, DonationRequest, DonorProfile, handleApiError, getNearbyHospitals, createRecipientRequest } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { toast as sonnerToast } from "sonner"
import UserProfileSetup from "@/components/user-profile-setup"

function Dashboard() {
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const [requests, setRequests] = useState<DonationRequest[]>([])
  const [matchedDonors, setMatchedDonors] = useState<any[]>([])
  const [hospitals, setHospitals] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showProfileSetup, setShowProfileSetup] = useState(false)
  const [verificationStatus, setVerificationStatus] = useState<string>('unverified')
  
  // Claim donor dialog state
  const [selectedDonor, setSelectedDonor] = useState<any>(null)
  const [isClaimDialogOpen, setIsClaimDialogOpen] = useState(false)
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false)
  const [claimForm, setClaimForm] = useState({
    preferredDate: '',
    preferredTime: '',
    preferredHospitalId: '',
    bloodUnits: '1',
    patientName: '',
    urgency: 'medium'
  })
  
  // Donate blood dialog state
  const [selectedRequest, setSelectedRequest] = useState<any>(null)
  const [isDonateDialogOpen, setIsDonateDialogOpen] = useState(false)
  const [isSubmittingDonation, setIsSubmittingDonation] = useState(false)
  const [donateForm, setDonateForm] = useState({
    preferredDate: '',
    preferredTime: '',
    preferredHospitalId: '',
    message: ''
  })

  // Document verification state
  const [isVerificationDialogOpen, setIsVerificationDialogOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedDocType, setSelectedDocType] = useState<string>('')
  const [isUploading, setIsUploading] = useState(false)
  const [verificationData, setVerificationData] = useState<any>({})

  // Create request state
  const [isCreateRequestOpen, setIsCreateRequestOpen] = useState(false)
  const [nearbyHospitals, setNearbyHospitals] = useState<any[]>([])
  const [selectedHospitalId, setSelectedHospitalId] = useState("")
  const [isFetchingHospitals, setIsFetchingHospitals] = useState(false)
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false)
  const [newRequest, setNewRequest] = useState({
    bloodType: "",
    urgency: "",
    description: "",
    patientName: "",
    patientAge: "",
    contactPerson: "",
    contactPhone: "",
    requiredBy: "",
  })

  // Appointments state
  const [appointments, setAppointments] = useState<any[]>([])
  
  // User's own requests state
  const [myRequests, setMyRequests] = useState<any[]>([])

  const donorProfile = profile as DonorProfile
  const isUser = user?.role === 'user'

  // Check if profile setup is needed for users (who can be donors or recipients)
  const needsProfileSetup = isUser && (!donorProfile || !donorProfile.blood_type || !donorProfile.city)

  useEffect(() => {
    if (needsProfileSetup) {
      setShowProfileSetup(true)
      setIsLoading(false)
    } else {
      loadDashboardData()
    }
  }, [user?.role, donorProfile?.blood_type, needsProfileSetup])

  // Also load data when user changes, even without profile
  useEffect(() => {
    if (!needsProfileSetup) {
      loadDashboardData()
    }
  }, [user])

  // Load verification status when user changes
  useEffect(() => {
    if (user) {
      loadVerificationStatus()
    } else {
      setVerificationStatus('unverified')
    }
  }, [user])

  // Fetch nearby hospitals when user profile loads
  useEffect(() => {
    const fetchUserHospitals = async () => {
      if (donorProfile && user?.role === 'user') {
        if (donorProfile.city && donorProfile.district && donorProfile.state) {
          setIsFetchingHospitals(true)
          try {
            const hospitals = await getNearbyHospitals(
              donorProfile.city,
              donorProfile.district,
              donorProfile.state,
              newRequest.bloodType || "O+"
            ) as any[]
            setNearbyHospitals(hospitals)
          } catch (error) {
            console.error("Failed to fetch nearby hospitals:", error)
            setNearbyHospitals([])
          } finally {
            setIsFetchingHospitals(false)
          }
        }
      }
    }
    fetchUserHospitals()
  }, [donorProfile, user, newRequest.bloodType])

  const loadVerificationStatus = async () => {
    try {
      console.log('🔍 Loading verification status...')
      const response = await api.getCurrentUserVerificationStatus()
      setVerificationData(response)
      
      // Determine overall verification status
      const hasAadhaarVerified = response.aadhaar?.verification_status === 'verified'
      const hasPANVerified = response.pan?.verification_status === 'verified'
      const hasHospitalVerified = response.hospital_registration?.verification_status === 'verified'
      
      // Check for pending verifications
      const hasAadhaarPending = response.aadhaar?.verification_status === 'pending'
      const hasPANPending = response.pan?.verification_status === 'pending'
      const hasHospitalPending = response.hospital_registration?.verification_status === 'pending'
      
      let status = 'unverified'
      
      // User is verified if they have at least one verified document
      if (hasAadhaarVerified || hasPANVerified || hasHospitalVerified) {
        status = 'verified'
      } else if (hasAadhaarPending || hasPANPending || hasHospitalPending) {
        status = 'pending'
      }
      
      console.log('✅ Verification status loaded:', status, response)
      setVerificationStatus(status)
    } catch (error) {
      console.error('❌ Failed to load verification status:', error)
      setVerificationStatus('unverified')
      setVerificationData({})
    }
  }

  const handleDocumentUpload = async () => {
    console.log('🚀 Upload button clicked', { selectedFile, selectedDocType });
    
    if (!selectedFile || !selectedDocType) {
      console.log('❌ Missing file or doc type');
      toast({
        title: "Missing Information",
        description: "Please select a file and document type",
        variant: "destructive"
      })
      return
    }

    try {
      setIsUploading(true)
      console.log('📤 Uploading document:', selectedDocType, selectedFile.name)
      
      const response = await api.uploadDocument(selectedFile, selectedDocType)
      console.log('✅ Upload response:', response)
      
      toast({
        title: "Document Uploaded",
        description: "Your document has been uploaded and is being processed",
      })
      
      // Reset form
      setSelectedFile(null)
      setSelectedDocType('')
      setIsVerificationDialogOpen(false)
      
      // Reload verification status
      await loadVerificationStatus()
      
    } catch (error) {
      console.error('❌ Document upload failed:', error)
      toast({
        title: "Upload Failed",
        description: `Failed to upload document: ${error.message}`,
        variant: "destructive"
      })
    } finally {
      setIsUploading(false)
    }
  }

  const loadAppointments = async () => {
    try {
      console.log('📅 Loading appointments...')
      const appointmentsData = await api.getRequesterAppointments()
      console.log('✅ Appointments loaded:', appointmentsData)
      
      // Log individual appointment details for debugging
      if (appointmentsData && appointmentsData.length > 0) {
        console.log('📋 First appointment details:', {
          date: appointmentsData[0].appointment_date,
          time: appointmentsData[0].appointment_time,
          status: appointmentsData[0].status,
          hospital: appointmentsData[0].hospital_name
        })
      }
      
      setAppointments(Array.isArray(appointmentsData) ? appointmentsData : [])
    } catch (error) {
      console.error('❌ Failed to load appointments:', error)
      setAppointments([])
    }
  }

  const loadMyRequests = async () => {
    try {
      console.log('📋 Loading my donation requests...')
      const token = localStorage.getItem('auth_token') || localStorage.getItem('token')
      if (!token) {
        setMyRequests([])
        return
      }

      const API_BASE_URL = process.env.NODE_ENV === 'production' 
        ? 'https://your-production-api.com' 
        : 'http://localhost:5000'

      const response = await fetch(`${API_BASE_URL}/api/requests/my-requests`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        console.log('✅ My requests loaded:', data)
        setMyRequests(Array.isArray(data) ? data : [])
      } else {
        console.warn('Failed to load my requests')
        setMyRequests([])
      }
    } catch (error) {
      console.error('❌ Failed to load my requests:', error)
      setMyRequests([])
    }
  }

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      console.log('🔍 Loading dashboard data...', { 
        isUser, 
        bloodType: donorProfile?.blood_type,
        userId: user?.id,
        userRole: user?.role 
      })
      
      // Load data for all users (public access)
      console.log('📊 Loading donation requests and available donors...')
      
      // Load data (public endpoints)
      const [allRequests, availableDonors, hospitalsData] = await Promise.allSettled([
        api.getDonationRequests(),
        api.getAvailableDonors(),
        api.getHospitals()
      ])
      
      if (allRequests.status === 'fulfilled' && Array.isArray(allRequests.value)) {
        console.log('✅ Donation requests loaded:', allRequests.value.length)
        setRequests(allRequests.value.slice(0, 5)) // Show top 5 most urgent
      } else {
        console.warn('getDonationRequests failed or returned invalid data:', allRequests)
        setRequests([])
      }
      
      if (availableDonors.status === 'fulfilled' && Array.isArray(availableDonors.value)) {
        console.log('✅ Available donors loaded:', availableDonors.value.length)
        setMatchedDonors(availableDonors.value.slice(0, 5)) // Show top 5 donors
      } else {
        console.warn('getAvailableDonors failed or returned invalid data:', availableDonors)
        setMatchedDonors([])
      }
      
      if (hospitalsData.status === 'fulfilled' && Array.isArray(hospitalsData.value)) {
        console.log('✅ Hospitals loaded:', hospitalsData.value.length)
        setHospitals(hospitalsData.value)
      } else {
        console.warn('getHospitals failed or returned invalid data:', hospitalsData)
        setHospitals([])
      }
      
      // Fetch verification status if user is logged in
      if (user) {
        await loadVerificationStatus()
      }
      
      // Load appointments for logged-in users
      if (user) {
        await loadAppointments()
        await loadMyRequests()
      }
      // If no profile data, just leave arrays empty - no error
    } catch (error) {
      // Don't show error toast for missing endpoints, just log
      console.warn("Dashboard data loading failed:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateRequest = () => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to create a blood request.",
        variant: "destructive"
      })
      return
    }
    setIsCreateRequestOpen(true)
  }

  const submitNewRequest = async () => {
    if (!user) {
      sonnerToast.error("Please sign in to submit a request")
      return
    }

    if (!newRequest.bloodType || !newRequest.urgency || !newRequest.description) {
      sonnerToast.error("Please fill in all required fields")
      return
    }

    if (!selectedHospitalId) {
      sonnerToast.error("Please select a hospital to send your request to")
      return
    }

    setIsSubmittingRequest(true)
    try {
      const requestPayload = {
        hospitalId: selectedHospitalId,
        bloodType: newRequest.bloodType,
        patientName: newRequest.patientName || user.name || 'Patient',
        patientAge: parseInt(newRequest.patientAge) || 0,
        unitsNeeded: 1,
        urgency: newRequest.urgency,
        medicalReason: newRequest.description,
        requiredBy: newRequest.requiredBy || new Date().toISOString(),
        contactPerson: newRequest.contactPerson || user.name || 'Contact',
        contactPhone: newRequest.contactPhone || donorProfile?.emergency_contact || '0000000000',
      }
      
      await createRecipientRequest(requestPayload)
      
      sonnerToast.success("Request submitted successfully! The hospital will review your request.")
      setIsCreateRequestOpen(false)
      
      // Reset form
      setNewRequest({
        bloodType: "",
        urgency: "",
        description: "",
        patientName: "",
        patientAge: "",
        contactPerson: "",
        contactPhone: "",
        requiredBy: "",
      })
      setSelectedHospitalId("")
      
      // Reload data
      loadDashboardData()
      
    } catch (error: any) {
      console.error('Failed to submit request:', error)
      const errorMessage = error?.message || error?.toString() || 'Failed to submit request'
      sonnerToast.error(`Error: ${errorMessage}`)
    } finally {
      setIsSubmittingRequest(false)
    }
  }

  const getUrgencyColor = (urgency: string | undefined) => {
    if (!urgency) return "bg-gray-100 text-gray-800 border-gray-200"
    
    switch (urgency.toLowerCase()) {
      case "critical":
        return "bg-red-100 text-red-800 border-red-200"
      case "urgent":
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "routine":
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "low":
        return "bg-blue-100 text-blue-800 border-blue-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffHours / 24)
    
    if (diffHours < 1) return "Less than 1 hour ago"
    if (diffHours < 24) return `${diffHours} hours ago`
    if (diffDays === 1) return "1 day ago"
    return `${diffDays} days ago`
  }

  // Handle claim donor action
  const handleClaimDonor = (donor: any) => {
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

  // Handle donate blood action
  const handleDonateBlood = (request: any) => {
    if (!user) {
      toast({
        title: "Login Required", 
        description: "Please log in to volunteer for blood donation.",
        variant: "destructive"
      })
      return
    }
    
    setSelectedRequest(request)
    setDonateForm({
      preferredDate: '',
      preferredTime: '',
      preferredHospitalId: '',
      message: ''
    })
    setIsDonateDialogOpen(true)
  }

  // Submit claim donor form
  const submitClaim = async () => {
    if (!selectedDonor || !user) return

    if (!claimForm.preferredDate || !claimForm.preferredTime || !claimForm.preferredHospitalId || !claimForm.patientName) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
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
          description: "Your claim has been submitted. The donor will be notified.",
        })
        setIsClaimDialogOpen(false)
        setSelectedDonor(null)
      } else {
        throw new Error(data.message || 'Failed to submit claim')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit claim. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsSubmittingClaim(false)
    }
  }

  // Submit donate blood form
  const submitDonation = async () => {
    if (!selectedRequest || !user) return

    if (!donateForm.preferredDate || !donateForm.preferredTime || !donateForm.preferredHospitalId) {
      toast({
        title: "Missing Information", 
        description: "Please fill in all required fields.",
        variant: "destructive"
      })
      return
    }

    try {
      setIsSubmittingDonation(true)
      
      const response = await fetch(`/api/bookings/donor-volunteer/${selectedRequest.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(donateForm)
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Volunteer Registered",
          description: "You've volunteered to donate blood. The requester will be notified.",
        })
        setIsDonateDialogOpen(false)
        setSelectedRequest(null)
      } else {
        throw new Error(data.message || 'Failed to register volunteer')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to register as volunteer. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsSubmittingDonation(false)
    }
  }

  // Show profile setup if needed
  if (showProfileSetup) {
    return <UserProfileSetup onComplete={() => setShowProfileSetup(false)} />
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <main className="container mx-auto px-6 py-8">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading dashboard...</span>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="container mx-auto px-6 py-8">
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">Hello, {donorProfile?.first_name && donorProfile?.last_name ? `${donorProfile.first_name} ${donorProfile.last_name}` : user?.name || 'User'}!</h1>
            <p className="text-xl text-gray-600 leading-relaxed">
              {isUser
                ? "Welcome to your unified dashboard. You can both help others by donating and find help when you need it."
                : "Welcome to your hospital dashboard. Manage blood requests and connect patients with donors."}
            </p>
          </div>
          {isUser && (
            <Button 
              size="lg" 
              className="bg-red-600 hover:bg-red-700 text-white" 
              onClick={handleCreateRequest}
            >
              <Plus className="h-5 w-5 mr-2" />
              Create Request
            </Button>
          )}
        </div>

        <Card className="mb-8 border-0 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl font-bold text-gray-900">
              <User className="h-6 w-6 text-blue-600" />
              Your Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="flex items-center gap-3">
                <div className="bg-red-50 p-2 rounded-lg">
                  <Heart className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <span className="font-semibold text-gray-900">Blood Type</span>
                  <div className="mt-1">
                    <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                      {donorProfile?.blood_type || 'Not set'}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-blue-50 p-2 rounded-lg">
                  <MapPin className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <span className="font-semibold text-gray-900">Location</span>
                  <div className="text-gray-600 mt-1">{donorProfile?.city || 'Not set'}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-green-50 p-2 rounded-lg">
                  <User className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <span className="font-semibold text-gray-900">Type</span>
                  <div className="mt-1">
                    <Badge className="bg-green-50 text-green-700 border-green-200">
                      {user?.role === "user" ? "User" : user?.role === "hospital" ? "Hospital" : "Guest"}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="bg-orange-50 p-2 rounded-lg">
                  <Clock className="h-5 w-5 text-orange-600" />
                </div>
                <div className="flex-1">
                  <span className="font-semibold text-gray-900">Verification</span>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge className={`${
                      verificationStatus === 'verified' 
                        ? 'bg-green-100 text-green-800 border-green-200' 
                        : verificationStatus === 'pending'
                        ? 'bg-yellow-100 text-yellow-800 border-yellow-200'
                        : 'bg-gray-100 text-gray-800 border-gray-200'
                    }`}>
                      {verificationStatus === 'verified' ? 'Verified' : 
                       verificationStatus === 'pending' ? 'Pending' : 'Unverified'}
                    </Badge>
                    {verificationStatus !== 'verified' && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 px-2 text-xs"
                        onClick={() => setIsVerificationDialogOpen(true)}
                      >
                        Upload Documents
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Content for unified users */}
        {isUser ? (
          <div className="space-y-12">
            {/* My Activity Section with Tabs */}
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-6">My Activity</h2>
              <Tabs defaultValue="appointments" className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="appointments" className="text-base">
                    My Appointments
                    {appointments.length > 0 && (
                      <Badge className="ml-2 bg-blue-100 text-blue-800 border-blue-200">{appointments.length}</Badge>
                    )}
                  </TabsTrigger>
                  <TabsTrigger value="requests" className="text-base">
                    My Requests
                    {myRequests.length > 0 && (
                      <Badge className="ml-2 bg-purple-100 text-purple-800 border-purple-200">{myRequests.length}</Badge>
                    )}
                  </TabsTrigger>
                </TabsList>

                {/* Appointments Tab */}
                <TabsContent value="appointments" className="space-y-6">
                  {appointments.length === 0 ? (
                    <Card className="text-center p-8">
                      <CardContent>
                        <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Scheduled Appointments</h3>
                        <p className="text-gray-600 dark:text-gray-300">You don't have any scheduled donation appointments at the moment.</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-6">
                      {/* Ongoing Appointments */}
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-4">Ongoing Appointments</h3>
                        {appointments.filter(apt => {
                          if (apt.status !== 'scheduled' && apt.status !== 'confirmed') return false
                          // Check if appointment date/time has passed
                          const appointmentDate = new Date(apt.appointment_date)
                          const [hours, minutes] = apt.appointment_time.split(':')
                          appointmentDate.setHours(parseInt(hours), parseInt(minutes), 0, 0)
                          return appointmentDate >= new Date()
                        }).length === 0 ? (
                          <p className="text-gray-600 text-sm">No ongoing appointments</p>
                        ) : (
                          <div className="grid gap-4">
                            {appointments.filter(apt => {
                              if (apt.status !== 'scheduled' && apt.status !== 'confirmed') return false
                              // Check if appointment date/time has passed
                              const appointmentDate = new Date(apt.appointment_date)
                              const [hours, minutes] = apt.appointment_time.split(':')
                              appointmentDate.setHours(parseInt(hours), parseInt(minutes), 0, 0)
                              return appointmentDate >= new Date()
                            }).map((appointment) => (
                              <Card key={appointment.id} className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white">
                                <CardHeader>
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <CardTitle className="text-lg font-bold text-gray-900">{appointment.hospital_name}</CardTitle>
                                      <CardDescription className="flex items-center gap-4 mt-2 text-gray-600">
                                        <span className="flex items-center gap-1">
                                          <Calendar className="h-3.5 w-3.5" />
                                          {new Date(appointment.appointment_date).toLocaleDateString('en-US', {
                                            weekday: 'short',
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric'
                                          })}
                                        </span>
                                        <span className="flex items-center gap-1">
                                          <Clock className="h-3.5 w-3.5" />
                                          {appointment.appointment_time}
                                        </span>
                                      </CardDescription>
                                    </div>
                                    <Badge className="bg-blue-100 text-blue-800 border-blue-200">{appointment.status}</Badge>
                                  </div>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-2 text-sm">
                                    {appointment.hospital_address && (
                                      <div className="flex items-start gap-2">
                                        <MapPin className="h-4 w-4 text-gray-500 mt-0.5" />
                                        <span className="text-gray-600">{appointment.hospital_address}</span>
                                      </div>
                                    )}
                                    {appointment.hospital_phone && (
                                      <div className="flex items-start gap-2">
                                        <Phone className="h-4 w-4 text-gray-500 mt-0.5" />
                                        <span className="text-gray-600">{appointment.hospital_phone}</span>
                                      </div>
                                    )}
                                    {appointment.patient_name && (
                                      <div className="flex items-start gap-2">
                                        <User className="h-4 w-4 text-gray-500 mt-0.5" />
                                        <span className="text-gray-600">
                                          Patient: {appointment.patient_name}
                                          {appointment.blood_type && ` • ${appointment.blood_type}`}
                                        </span>
                                      </div>
                                    )}
                                    {appointment.notes && (
                                      <div className="flex items-start gap-2">
                                        <AlertCircle className="h-4 w-4 text-gray-500 mt-0.5" />
                                        <span className="text-gray-600">{appointment.notes}</span>
                                      </div>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Past Appointments */}
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-4">Past Appointments</h3>
                        {appointments.filter(apt => {
                          // Include explicitly completed/cancelled/no_show appointments
                          if (apt.status === 'completed' || apt.status === 'cancelled' || apt.status === 'no_show') return true
                          // Include scheduled/confirmed appointments that have passed
                          if (apt.status === 'scheduled' || apt.status === 'confirmed') {
                            const appointmentDate = new Date(apt.appointment_date)
                            const [hours, minutes] = apt.appointment_time.split(':')
                            appointmentDate.setHours(parseInt(hours), parseInt(minutes), 0, 0)
                            return appointmentDate < new Date()
                          }
                          return false
                        }).length === 0 ? (
                          <p className="text-gray-600 text-sm">No past appointments</p>
                        ) : (
                          <div className="grid gap-4">
                            {appointments.filter(apt => {
                              // Include explicitly completed/cancelled/no_show appointments
                              if (apt.status === 'completed' || apt.status === 'cancelled' || apt.status === 'no_show') return true
                              // Include scheduled/confirmed appointments that have passed
                              if (apt.status === 'scheduled' || apt.status === 'confirmed') {
                                const appointmentDate = new Date(apt.appointment_date)
                                const [hours, minutes] = apt.appointment_time.split(':')
                                appointmentDate.setHours(parseInt(hours), parseInt(minutes), 0, 0)
                                return appointmentDate < new Date()
                              }
                              return false
                            }).map((appointment) => (
                              <Card key={appointment.id} className="border-0 shadow-sm bg-gray-50">
                                <CardHeader>
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <CardTitle className="text-lg font-bold text-gray-700">{appointment.hospital_name}</CardTitle>
                                      <CardDescription className="flex items-center gap-4 mt-2 text-gray-500">
                                        <span className="flex items-center gap-1">
                                          <Calendar className="h-3.5 w-3.5" />
                                          {new Date(appointment.appointment_date).toLocaleDateString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric'
                                          })}
                                        </span>
                                        <span className="flex items-center gap-1">
                                          <Clock className="h-3.5 w-3.5" />
                                          {appointment.appointment_time}
                                        </span>
                                      </CardDescription>
                                    </div>
                                    <Badge className={`${
                                      appointment.status === 'completed' 
                                        ? 'bg-green-100 text-green-800 border-green-200'
                                        : 'bg-gray-100 text-gray-800 border-gray-200'
                                    }`}>
                                      {appointment.status}
                                    </Badge>
                                  </div>
                                </CardHeader>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </TabsContent>

                {/* My Requests Tab */}
                <TabsContent value="requests" className="space-y-6">
                  {myRequests.length === 0 ? (
                    <Card className="text-center p-8">
                      <CardContent>
                        <Heart className="h-12 w-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Requests Yet</h3>
                        <p className="text-gray-600 dark:text-gray-300 mb-4">You haven't created any blood requests yet.</p>
                        <Button onClick={handleCreateRequest} className="bg-red-600 hover:bg-red-700">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Request
                        </Button>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="space-y-6">
                      {/* Current/Active Requests */}
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-4">Current Requests</h3>
                        {myRequests.filter(req => req.status === 'active' || req.status === 'pending').length === 0 ? (
                          <p className="text-gray-600 text-sm">No active requests</p>
                        ) : (
                          <div className="grid gap-4">
                            {myRequests.filter(req => req.status === 'active' || req.status === 'pending').map((request) => (
                              <Card key={request.id} className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white">
                                <CardHeader>
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <CardTitle className="text-lg font-bold text-gray-900">{request.patient_name}</CardTitle>
                                      <CardDescription className="flex items-center gap-4 mt-2 text-gray-600">
                                        <span className="flex items-center gap-1">
                                          <Heart className="h-3.5 w-3.5" />
                                          {request.blood_type_needed || request.blood_type}
                                        </span>
                                        <span className="flex items-center gap-1">
                                          <Clock className="h-3.5 w-3.5" />
                                          {new Date(request.created_at).toLocaleDateString()}
                                        </span>
                                      </CardDescription>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                      <Badge className={getUrgencyColor(request.urgency_level || request.urgency)}>
                                        {request.urgency_level || request.urgency}
                                      </Badge>
                                      <Badge className={`${
                                        request.assigned_donor_id || request.volunteer_donor_id
                                          ? 'bg-green-100 text-green-800 border-green-200'
                                          : request.is_public
                                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                                          : 'bg-yellow-100 text-yellow-800 border-yellow-200'
                                      }`}>
                                        {request.assigned_donor_id || request.volunteer_donor_id ? (
                                          <><CheckCircle className="h-3 w-3 mr-1" /> Donor Assigned</>
                                        ) : request.is_public ? (
                                          <><Hourglass className="h-3 w-3 mr-1" /> Public - Active</>
                                        ) : (
                                          <><Hourglass className="h-3 w-3 mr-1" /> Pending Hospital</>
                                        )}
                                      </Badge>
                                    </div>
                                  </div>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-2 text-sm">
                                    <p className="text-gray-600">
                                      <strong className="text-gray-900">Units Needed:</strong> {request.units_needed}
                                    </p>
                                    <p className="text-gray-600">
                                      <strong className="text-gray-900">Required By:</strong> {new Date(request.required_by).toLocaleDateString()}
                                    </p>
                                    {request.case_description && (
                                      <p className="text-gray-600">
                                        <strong className="text-gray-900">Description:</strong> {request.case_description}
                                      </p>
                                    )}
                                  </div>
                                </CardContent>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Past Requests */}
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900 mb-4">Past Requests</h3>
                        {myRequests.filter(req => req.status === 'fulfilled' || req.status === 'cancelled' || req.status === 'expired').length === 0 ? (
                          <p className="text-gray-600 text-sm">No past requests</p>
                        ) : (
                          <div className="grid gap-4">
                            {myRequests.filter(req => req.status === 'fulfilled' || req.status === 'cancelled' || req.status === 'expired').map((request) => (
                              <Card key={request.id} className="border-0 shadow-sm bg-gray-50">
                                <CardHeader>
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <CardTitle className="text-lg font-bold text-gray-700">{request.patient_name}</CardTitle>
                                      <CardDescription className="flex items-center gap-4 mt-2 text-gray-500">
                                        <span className="flex items-center gap-1">
                                          <Heart className="h-3.5 w-3.5" />
                                          {request.blood_type_needed || request.blood_type}
                                        </span>
                                        <span className="flex items-center gap-1">
                                          <Clock className="h-3.5 w-3.5" />
                                          {new Date(request.created_at).toLocaleDateString()}
                                        </span>
                                      </CardDescription>
                                    </div>
                                    <Badge className={`${
                                      request.status === 'fulfilled'
                                        ? 'bg-green-100 text-green-800 border-green-200'
                                        : request.status === 'cancelled'
                                        ? 'bg-red-100 text-red-800 border-red-200'
                                        : 'bg-gray-100 text-gray-800 border-gray-200'
                                    }`}>
                                      {request.status === 'fulfilled' ? (
                                        <><CheckCircle className="h-3 w-3 mr-1" /> Fulfilled</>
                                      ) : request.status === 'cancelled' ? (
                                        <><XCircle className="h-3 w-3 mr-1" /> Cancelled</>
                                      ) : (
                                        request.status
                                      )}
                                    </Badge>
                                  </div>
                                </CardHeader>
                              </Card>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
            
            {/* Donation Opportunities Section */}
            <div>
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-3xl font-bold text-gray-900">Donation Opportunities</h2>
                <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  Smart Recommendations
                </div>
              </div>
            {requests.length === 0 ? (
              <Card className="text-center p-8">
                <CardContent>
                  <Heart className="h-12 w-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Requests Available</h3>
                  <p className="text-gray-600 dark:text-gray-300">There are no blood requests matching your profile at the moment.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {Array.isArray(requests) && requests.map((request) => (
                  <Card key={request.id} className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-xl font-bold text-gray-900">{request.patient_name}</CardTitle>
                          <CardDescription className="flex items-center gap-6 mt-3 text-gray-600">
                            <span className="flex items-center gap-2">
                              <Heart className="h-4 w-4" />
                              {request.blood_type}
                            </span>
                            <span className="flex items-center gap-2">
                              <MapPin className="h-4 w-4" />
                              {request.department} Dept.
                            </span>
                            <span className="flex items-center gap-2">
                              <Clock className="h-4 w-4" />
                              {formatTimeAgo(request.created_at)}
                            </span>
                          </CardDescription>
                        </div>
                        <Badge className={getUrgencyColor(request.urgency_level)}>{request.urgency_level}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="flex items-start justify-between">
                      <div className="space-y-2 flex-grow pr-4">
                        <p className="text-gray-600">
                          <strong className="text-gray-900">Units Needed:</strong> {request.units_needed}
                        </p>
                        <p className="text-gray-600">
                          <strong className="text-gray-900">Doctor:</strong> {request.doctor_name}
                        </p>
                        <p className="text-gray-600">
                          <strong className="text-gray-900">Required By:</strong> {new Date(request.required_by).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex-shrink-0">
                        <Button 
                          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={() => handleDonateBlood(request)}
                          disabled={verificationStatus !== 'verified'}
                          title={verificationStatus !== 'verified' ? 'Please complete your verification to donate blood' : ''}
                        >
                          <Heart className="h-4 w-4 mr-2" />
                          Donate Blood
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            </div>
          </div>
        ) : (
          <div className="text-center p-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Welcome</h2>
            <p className="text-gray-600">Please complete your profile setup to access the dashboard features.</p>
          </div>
        )}
      </main>

      {/* Claim Donor Dialog */}
      <Dialog open={isClaimDialogOpen} onOpenChange={setIsClaimDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Claim Donor: {selectedDonor?.first_name} {selectedDonor?.last_name}</DialogTitle>
            <DialogDescription>
              Please provide details for claiming this {selectedDonor?.blood_type} donor.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="patientName">Patient Name *</Label>
              <Input
                id="patientName"
                value={claimForm.patientName}
                onChange={(e) => setClaimForm(prev => ({ ...prev, patientName: e.target.value }))}
                placeholder="Enter patient name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="bloodUnits">Blood Units Needed *</Label>
              <Select value={claimForm.bloodUnits} onValueChange={(value) => setClaimForm(prev => ({ ...prev, bloodUnits: value }))}>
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
            <div className="grid gap-2">
              <Label htmlFor="urgency">Urgency Level *</Label>
              <Select value={claimForm.urgency} onValueChange={(value) => setClaimForm(prev => ({ ...prev, urgency: value }))}>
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
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="preferredDate">Preferred Date *</Label>
                <Input
                  id="preferredDate"
                  type="date"
                  value={claimForm.preferredDate}
                  onChange={(e) => setClaimForm(prev => ({ ...prev, preferredDate: e.target.value }))}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <Label htmlFor="preferredTime">Preferred Time *</Label>
                <Input
                  id="preferredTime"
                  type="time"
                  value={claimForm.preferredTime}
                  onChange={(e) => setClaimForm(prev => ({ ...prev, preferredTime: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="preferredHospital">Preferred Hospital *</Label>
              <Select value={claimForm.preferredHospitalId} onValueChange={(value) => setClaimForm(prev => ({ ...prev, preferredHospitalId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select hospital" />
                </SelectTrigger>
                <SelectContent>
                  {hospitals.map((hospital) => (
                    <SelectItem key={hospital.id} value={hospital.id}>
                      {hospital.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsClaimDialogOpen(false)}
              disabled={isSubmittingClaim}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={submitClaim}
              disabled={isSubmittingClaim}
              className="flex-1 bg-red-600 hover:bg-red-700"
            >
              {isSubmittingClaim ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Submit Claim
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Donate Blood Dialog */}
      <Dialog open={isDonateDialogOpen} onOpenChange={setIsDonateDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Volunteer to Donate Blood</DialogTitle>
            <DialogDescription>
              Patient: {selectedRequest?.patient_name} needs {selectedRequest?.blood_type} blood
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="donatePreferredDate">Preferred Date *</Label>
                <Input
                  id="donatePreferredDate"
                  type="date"
                  value={donateForm.preferredDate}
                  onChange={(e) => setDonateForm(prev => ({ ...prev, preferredDate: e.target.value }))}
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div>
                <Label htmlFor="donatePreferredTime">Preferred Time *</Label>
                <Input
                  id="donatePreferredTime"
                  type="time"
                  value={donateForm.preferredTime}
                  onChange={(e) => setDonateForm(prev => ({ ...prev, preferredTime: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="donatePreferredHospital">Preferred Hospital *</Label>
              <Select value={donateForm.preferredHospitalId} onValueChange={(value) => setDonateForm(prev => ({ ...prev, preferredHospitalId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select hospital" />
                </SelectTrigger>
                <SelectContent>
                  {hospitals.map((hospital) => (
                    <SelectItem key={hospital.id} value={hospital.id}>
                      {hospital.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="message">Message (Optional)</Label>
              <Textarea
                id="message"
                placeholder="Any additional message for the patient or hospital..."
                value={donateForm.message}
                onChange={(e) => setDonateForm(prev => ({ ...prev, message: e.target.value }))}
                rows={3}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsDonateDialogOpen(false)}
              disabled={isSubmittingDonation}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={submitDonation}
              disabled={isSubmittingDonation}
              className="flex-1 bg-blue-600 hover:bg-blue-700"
            >
              {isSubmittingDonation ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Volunteer to Donate
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Document Verification Dialog */}
      <Dialog open={isVerificationDialogOpen} onOpenChange={setIsVerificationDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white dark:bg-gray-900">
          <DialogHeader>
            <DialogTitle className="text-gray-900 dark:text-white">Upload Verification Documents</DialogTitle>
            <DialogDescription className="text-gray-600 dark:text-gray-300">
              Upload your identity documents for verification. Supported documents: Aadhaar Card, PAN Card
              {user?.role === 'hospital' && ', Hospital Registration Certificate'}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="docType" className="text-gray-700 dark:text-gray-200">Document Type</Label>
              <Select value={selectedDocType} onValueChange={setSelectedDocType}>
                <SelectTrigger className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white">
                  <SelectValue placeholder="Select document type" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600">
                  <SelectItem value="aadhaar" className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700">Aadhaar Card</SelectItem>
                  <SelectItem value="pan" className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700">PAN Card</SelectItem>
                  {user?.role === 'hospital' && (
                    <SelectItem value="hospital_registration" className="text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700">Hospital Registration</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="document" className="text-gray-700 dark:text-gray-200">Upload Document</Label>
              <Input
                id="document"
                type="file"
                accept="image/*,.pdf"
                className="bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white file:bg-gray-50 dark:file:bg-gray-700 file:text-gray-900 dark:file:text-white"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null
                  console.log('📁 File selected:', file?.name, file?.size, file?.type)
                  setSelectedFile(file)
                }}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Supported formats: JPG, PNG, PDF (max 5MB)
              </p>
              {selectedFile && (
                <p className="text-xs text-blue-600 dark:text-blue-400">
                  Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)}KB)
                </p>
              )}
            </div>

            {/* Current verification status */}
            {Object.keys(verificationData).length > 0 && (
              <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                <h4 className="font-medium text-sm mb-2 text-gray-900 dark:text-white">Current Status:</h4>
                <div className="space-y-1">
                  {verificationData.aadhaar && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-700 dark:text-gray-300">Aadhaar Card:</span>
                      <Badge className={`text-xs ${
                        verificationData.aadhaar.verification_status === 'verified' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                          : verificationData.aadhaar.verification_status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      }`}>
                        {verificationData.aadhaar.verification_status}
                      </Badge>
                    </div>
                  )}
                  {verificationData.pan && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-700 dark:text-gray-300">PAN Card:</span>
                      <Badge className={`text-xs ${
                        verificationData.pan.verification_status === 'verified' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                          : verificationData.pan.verification_status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      }`}>
                        {verificationData.pan.verification_status}
                      </Badge>
                    </div>
                  )}
                  {verificationData.hospital_registration && (
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-700 dark:text-gray-300">Hospital Reg:</span>
                      <Badge className={`text-xs ${
                        verificationData.hospital_registration.verification_status === 'verified' 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                          : verificationData.hospital_registration.verification_status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                      }`}>
                        {verificationData.hospital_registration.verification_status}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setIsVerificationDialogOpen(false)}
              disabled={isUploading}
              className="flex-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDocumentUpload}
              disabled={isUploading || !selectedFile || !selectedDocType}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            >
              {isUploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Upload Document
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Request Dialog */}
      <Dialog open={isCreateRequestOpen} onOpenChange={setIsCreateRequestOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Plus className="h-5 w-5 text-red-600" />
              <span>Create Blood Request</span>
            </DialogTitle>
            <DialogDescription>
              Fill in the details below to create a blood request. We'll suggest nearby hospitals based on your location.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Blood Type */}
            <div>
              <Label htmlFor="blood-type">Blood Type Required *</Label>
              <Select 
                value={newRequest.bloodType}
                onValueChange={(value) => setNewRequest({...newRequest, bloodType: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select blood type" />
                </SelectTrigger>
                <SelectContent>
                  {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Urgency */}
            <div>
              <Label htmlFor="urgency">Urgency Level *</Label>
              <Select 
                value={newRequest.urgency}
                onValueChange={(value) => setNewRequest({...newRequest, urgency: value})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select urgency" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical (Within 2 hours)</SelectItem>
                  <SelectItem value="urgent">Urgent (Within 24 hours)</SelectItem>
                  <SelectItem value="moderate">Moderate (Within 3 days)</SelectItem>
                  <SelectItem value="routine">Routine (Within 1 week)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Hospital Selection */}
            {nearbyHospitals.length > 0 && (
              <div>
                <Label htmlFor="hospital">Select Hospital *</Label>
                <Select 
                  value={selectedHospitalId}
                  onValueChange={setSelectedHospitalId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a hospital" />
                  </SelectTrigger>
                  <SelectContent>
                    {nearbyHospitals.map((hospital: any, index: number) => (
                      <SelectItem key={hospital.id} value={hospital.id.toString()}>
                        {hospital.hospital_name} - {hospital.city}
                        {hospital.proximity_score === 1 && " (Same City)"}
                        {hospital.proximity_score === 2 && " (Same District)"}
                        {hospital.proximity_score === 3 && " (Same State)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isFetchingHospitals && (
                  <p className="text-sm text-gray-500 mt-1 flex items-center">
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    Finding nearby hospitals...
                  </p>
                )}
              </div>
            )}

            {/* Patient Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="patient-name">Patient Name</Label>
                <Input
                  id="patient-name"
                  value={newRequest.patientName}
                  onChange={(e) => setNewRequest({...newRequest, patientName: e.target.value})}
                  placeholder="Optional"
                />
              </div>
              <div>
                <Label htmlFor="patient-age">Patient Age</Label>
                <Input
                  id="patient-age"
                  type="number"
                  value={newRequest.patientAge}
                  onChange={(e) => setNewRequest({...newRequest, patientAge: e.target.value})}
                  placeholder="Optional"
                />
              </div>
            </div>

            {/* Contact Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contact-person">Contact Person</Label>
                <Input
                  id="contact-person"
                  value={newRequest.contactPerson}
                  onChange={(e) => setNewRequest({...newRequest, contactPerson: e.target.value})}
                  placeholder={user?.name || "Your name"}
                />
              </div>
              <div>
                <Label htmlFor="contact-phone">Contact Phone</Label>
                <Input
                  id="contact-phone"
                  type="tel"
                  value={newRequest.contactPhone}
                  onChange={(e) => setNewRequest({...newRequest, contactPhone: e.target.value})}
                  placeholder={donorProfile?.emergency_contact || "Phone number"}
                />
              </div>
            </div>

            {/* Required By Date */}
            <div>
              <Label htmlFor="required-by">Required By Date</Label>
              <Input
                id="required-by"
                type="date"
                value={newRequest.requiredBy}
                onChange={(e) => setNewRequest({...newRequest, requiredBy: e.target.value})}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            {/* Medical Reason */}
            <div>
              <Label htmlFor="description">Medical Reason / Case Description *</Label>
              <Textarea
                id="description"
                value={newRequest.description}
                onChange={(e) => setNewRequest({...newRequest, description: e.target.value})}
                placeholder="Describe the medical condition and why blood is needed..."
                rows={4}
              />
            </div>
          </div>

          <div className="flex space-x-3 pt-4">
            <Button 
              variant="outline" 
              onClick={() => setIsCreateRequestOpen(false)}
              className="flex-1"
              disabled={isSubmittingRequest}
            >
              Cancel
            </Button>
            <Button 
              onClick={submitNewRequest}
              className="flex-1 bg-red-600 hover:bg-red-700"
              disabled={isSubmittingRequest || !newRequest.bloodType || !newRequest.urgency || !newRequest.description || !selectedHospitalId}
            >
              {isSubmittingRequest ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Request"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default withAuth(Dashboard, ['user'])
