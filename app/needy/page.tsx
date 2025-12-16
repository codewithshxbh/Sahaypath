"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { MapPin, Calendar, Heart, Phone, Clock, User, Eye, EyeOff, Loader2, AlertCircle, Shield, Plus } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { api, DonationRequest, getNearbyHospitals, createRecipientRequest } from "@/lib/api"
import { toast as sonnerToast } from "sonner"
import { Textarea } from "@/components/ui/textarea"

interface Hospital {
  id: string
  hospital_name: string
  city: string
}

export default function NeedyPage() {
  const { user, profile } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [requests, setRequests] = useState<DonationRequest[]>([])
  const [hospitals, setHospitals] = useState<Hospital[]>([])
  const [loadingRequests, setLoadingRequests] = useState(true)
  const [showProfile, setShowProfile] = useState(false)
  const [isOptDialogOpen, setIsOptDialogOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<DonationRequest | null>(null)
  const [isSubmittingOpt, setIsSubmittingOpt] = useState(false)
  const [userVerificationStatus, setUserVerificationStatus] = useState<string>('unverified')
  
  // Create request dialog state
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

  // Redirect hospital users to their dashboard
  useEffect(() => {
    if (user?.role === 'hospital') {
      window.location.href = '/dashboard/hospital'
    }
  }, [user])
  
  // Opt form data
  const [optForm, setOptForm] = useState({
    bloodUnits: '1',
    preferredDate: '',
    preferredTime: '',
    notes: ''
  })

  // Load saved toggle state from localStorage
  useEffect(() => {
    const savedShowAsDonor = localStorage.getItem('showMeAsDonor')
    if (savedShowAsDonor === 'true') {
      setShowProfile(true)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [])

  // Check user verification status function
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
  };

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

  // Save toggle state to localStorage whenever it changes
  const handleToggleProfile = (checked: boolean) => {
    setShowProfile(checked)
    localStorage.setItem('showMeAsDonor', checked.toString())
  };

  // Fetch donation requests from API
  const loadData = async () => {
    setLoadingRequests(true)
    try {
      console.log('🔍 Fetching all donation requests with recommendation system...')
      
      const [requestsData, hospitalsData] = await Promise.all([
        api.getDonationRequests(),
        api.getHospitals()
      ])
      
      console.log('📊 Request order (recommendation system active):', requestsData?.slice(0, 3)?.map(r => ({
        id: r.id,
        bloodType: r.blood_type,
        urgency: r.urgency,
        requiredBy: r.required_by,
        hospitalName: r.hospital_name,
        location: r.location
      })))
      
      // Ensure we always set an array
      setRequests(Array.isArray(requestsData) ? requestsData : [])
      setHospitals(Array.isArray(hospitalsData) ? hospitalsData : [])
      
      // Check user verification status if logged in
      if (user) {
        try {
          const verificationStatus = await checkUserVerificationStatus()
          setUserVerificationStatus(verificationStatus)
        } catch (error) {
          console.log('User verification check failed, assuming unverified')
          setUserVerificationStatus('unverified')
        }
      }
    } catch (error) {
      console.error("❌ Could not load donation requests:", error)
      setRequests([])
      setHospitals([])
    } finally {
      setLoadingRequests(false)
    }
  };

  const handleDonateForRequest = (request: DonationRequest) => {
    if (!user) {
      toast({
        title: "Login Required",
        description: "Please log in to donate blood.",
        variant: "destructive"
      })
      return
    }
    
    if (userVerificationStatus !== 'verified') {
      toast({
        title: "Verification Required",
        description: "Please complete verification to donate blood.",
        variant: "destructive"
      })
      return
    }

    setSelectedRequest(request)
    setOptForm({
      bloodUnits: '1',
      preferredDate: '',
      preferredTime: '',
      notes: ''
    })
    setIsOptDialogOpen(true)
  };

  // Fetch nearby hospitals when user profile loads
  useEffect(() => {
    const fetchUserHospitals = async () => {
      if (profile && user?.role === 'user') {
        const donorProfile = profile as any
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
  }, [profile, user, newRequest.bloodType])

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
        contactPhone: newRequest.contactPhone || (profile as any)?.emergency_contact || '0000000000',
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
      loadData()
      
    } catch (error: any) {
      console.error('Failed to submit request:', error)
      const errorMessage = error?.message || error?.toString() || 'Failed to submit request'
      sonnerToast.error(`Error: ${errorMessage}`)
    } finally {
      setIsSubmittingRequest(false)
    }
  }

  const submitOpt = async () => {
    if (!selectedRequest || !user) return

    setIsSubmittingOpt(true)
    try {
      const response = await fetch('/api/booking/donor-opt/' + selectedRequest.id, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          units: parseInt(optForm.bloodUnits),
          preferred_date: optForm.preferredDate,
          preferred_time: optForm.preferredTime,
          notes: optForm.notes
        })
      })

      const result = await response.json()
      
      if (result.success) {
        toast({
          title: "Donation Request Submitted!",
          description: "Your donation request has been submitted. The patient will be notified.",
        })
        setIsOptDialogOpen(false)
        setSelectedRequest(null)
        loadData() // Refresh the data
      } else {
        throw new Error(result.message || 'Failed to submit opt')
      }

    } catch (error) {
      console.error('Opt submission error:', error)
      toast({
        title: "Donation Request Failed",
        description: error instanceof Error ? error.message : "Failed to submit donation request. Please try again.",
        variant: "destructive"
      })
    } finally {
      setIsSubmittingOpt(false)
    }
  };

  const getUrgencyColor = (urgency: string) => {
    switch (urgency?.toLowerCase()) {
      case "critical":
        return "bg-red-100 text-red-700 border border-red-300"
      case "high":
      case "urgent":
        return "bg-orange-100 text-orange-700 border border-orange-300"
      case "medium":
      case "routine":
        return "bg-yellow-100 text-yellow-700 border border-yellow-300"
      case "low":
        return "bg-blue-100 text-blue-700 border border-blue-300"
      default:
        return "bg-gray-100 text-gray-700 border border-gray-300"
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Header Section */}
      <section className="py-12 px-6 bg-gray-50">
        <div className="container mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Donate Blood & Save Lives</h1>
              <p className="text-xl text-gray-600">Find people who need your blood type. Your donation can save lives.</p>
              {!user && (
                <p className="text-sm text-orange-600 mt-2">
                  <AlertCircle className="h-4 w-4 inline mr-1" />
                  Login and verify your account to donate blood
                </p>
              )}
            </div>
            
            {/* Create Request Button */}
            {user?.role !== 'hospital' && (
              <Button size="lg" className="bg-red-600 hover:bg-red-700 text-white" onClick={handleCreateRequest}>
                <Plus className="h-5 w-5 mr-2" />
                Create Request
              </Button>
            )}
          </div>

          {/* Profile Toggle */}
          {user && profile?.profile_type === 'donor' && (
            <div className="flex items-center justify-center space-x-4 mb-8 p-6 bg-white rounded-2xl shadow-md border-l-4 border-red-500 max-w-md mx-auto">
              <div className="flex items-center space-x-3">
                {showProfile ? (
                  <Eye className="h-5 w-5 text-red-600" />
                ) : (
                  <EyeOff className="h-5 w-5 text-gray-400" />
                )}
                <Label htmlFor="show-profile" className="text-sm font-medium cursor-pointer">
                  Show me as available donor
                </Label>
              </div>
              <div className="relative">
                <Switch
                  id="show-profile"
                  checked={showProfile}
                  onCheckedChange={handleToggleProfile}
                  className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-red-500 data-[state=checked]:to-red-600 data-[state=unchecked]:bg-gray-300 shadow-lg transition-all duration-300 ease-in-out transform hover:scale-105"
                />
                <div className={`absolute inset-0 rounded-full transition-all duration-300 ${showProfile ? 'shadow-lg shadow-red-200' : 'shadow-sm shadow-gray-200'}`} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Requests Section */}
      <section className="px-6 pb-12">
        <div className="container mx-auto">

          {/* Donation Requests List */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            {loadingRequests ? (
              <div className="flex justify-center items-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600">Loading requests...</span>
              </div>
            ) : requests.length === 0 ? (
              <div className="text-center py-12">
                <Heart className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Donation Requests Available</h3>
                <p className="text-gray-600">
                  There are no active donation requests at the moment.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {requests.map((request) => (
                  <Card key={request.id} className="shadow-sm hover:shadow-md transition-shadow bg-white border-l-4 border-l-red-500 h-full">
                    <CardContent className="p-6 flex flex-col h-full">
                      <div className="mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-3xl font-bold text-red-600">
                            {request.blood_type}
                          </span>
                          <span className="text-base text-gray-600">
                            {request.units_needed} unit{request.units_needed > 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>

                      
                      <div className="space-y-2 mb-4 flex-grow">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-gray-600">
                            <MapPin className="h-4 w-4 flex-shrink-0" />
                            <span className="text-sm">{request.hospital_city || request.location || 'Location not specified'}</span>
                          </div>
                          {(request as any).urgency && (
                            <div className={`px-2 py-1 text-xs font-medium rounded-full whitespace-nowrap ${getUrgencyColor((request as any).urgency)}`}>
                              {(request as any).urgency.toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar className="h-4 w-4 flex-shrink-0" />
                          <span className="text-sm">
                            Required: {new Date(request.required_by).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <User className="h-4 w-4 flex-shrink-0" />
                          <span className="text-sm">Patient: {request.patient_name}</span>
                        </div>
                        <div className="flex items-start gap-2 text-gray-600">
                          <MapPin className="h-4 w-4 flex-shrink-0 mt-0.5" />
                          <div className="text-sm">
                            <div className="font-medium text-gray-900">{request.hospital_name || 'Hospital not specified'}</div>
                            {request.hospital_address && (
                              <div className="text-gray-600 text-xs mt-0.5">{request.hospital_address}</div>
                            )}
                          </div>
                        </div>

                        {request.medical_reason && (
                          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-sm">
                            <div className="text-gray-800">
                              <strong className="text-red-700">Medical Reason:</strong> <span className="text-gray-700">{request.medical_reason}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-auto">
                        <Button 
                        onClick={() => handleDonateForRequest(request)}
                        disabled={!user || userVerificationStatus !== 'verified'}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium disabled:text-gray-200"
                      >
                        {!user ? "Login to Donate" : 
                         userVerificationStatus !== 'verified' ? `Verification Required (${userVerificationStatus})` :
                         "Donate Blood"}
                        </Button>
                      </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          </div>
        </div>
      </section>

      {/* Opt Dialog */}
      <Dialog open={isOptDialogOpen} onOpenChange={setIsOptDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Heart className="h-5 w-5 text-red-600" />
              <span>Opt for Donation</span>
            </DialogTitle>
            <DialogDescription>
              Please provide your availability details for this donation request.
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-4">
              <div className="p-4 bg-red-50 rounded-lg border-l-4 border-red-500">
                <h4 className="font-semibold text-red-800">
                  {selectedRequest.blood_type} Blood - {selectedRequest.units_needed} unit{selectedRequest.units_needed > 1 ? 's' : ''}
                </h4>
                <p className="text-sm text-red-700">
                  For: {selectedRequest.patient_name} in {selectedRequest.department}
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <Label htmlFor="blood-units">Blood Units to Donate</Label>
                  <Select 
                    value={optForm.bloodUnits}
                    onValueChange={(value) => setOptForm({...optForm, bloodUnits: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 unit</SelectItem>
                      <SelectItem value="2">2 units</SelectItem>
                      <SelectItem value="3">3 units</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="preferred-date">Preferred Date</Label>
                  <Input
                    id="preferred-date"
                    type="date"
                    value={optForm.preferredDate}
                    onChange={(e) => setOptForm({...optForm, preferredDate: e.target.value})}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div>
                  <Label htmlFor="preferred-time">Preferred Time</Label>
                  <Input
                    id="preferred-time"
                    type="time"
                    value={optForm.preferredTime}
                    onChange={(e) => setOptForm({...optForm, preferredTime: e.target.value})}
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Additional Notes (Optional)</Label>
                  <Input
                    id="notes"
                    value={optForm.notes}
                    onChange={(e) => setOptForm({...optForm, notes: e.target.value})}
                    placeholder="Any additional information..."
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <Button 
              variant="outline" 
              onClick={() => setIsOptDialogOpen(false)}
              className="flex-1"
              disabled={isSubmittingOpt}
            >
              Cancel
            </Button>
            <Button 
              onClick={submitOpt}
              className="flex-1 bg-red-600 hover:bg-red-700"
              disabled={isSubmittingOpt || !optForm.preferredDate || !optForm.preferredTime}
            >
              {isSubmittingOpt ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Opt"
              )}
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
                  placeholder={(profile as any)?.emergency_contact || "Phone number"}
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