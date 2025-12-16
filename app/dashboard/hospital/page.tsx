"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Hospital,
  Plus,
  Users,
  AlertTriangle,
  Clock,
  TrendingUp,
  Activity,
  Calendar,
  Phone,
  Mail,
  MapPin,
  BarChart3,
  Loader2,
  CheckCircle,
  XCircle,
  UserCheck,
  Heart,
  Timer,
  Eye,
  Search
} from "lucide-react"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { useAuth, withAuth } from "@/lib/auth-context"
import { api, DonationRequest, BloodInventory, HospitalProfile, handleApiError, showSuccessMessage } from "@/lib/api"

const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]

interface PendingRequest extends DonationRequest {
  days_remaining: number
  donor_name?: string
  donor_phone?: string
  donor_location?: string
  auto_reject_date?: string
}

interface AcceptedRequest extends PendingRequest {
  accepted_date: string
}

interface NeedyRequest {
  id: string
  name: string
  blood_type: string
  units_needed: number
  location: string
  phone: string
  medical_reason: string
  urgency: 'critical' | 'urgent' | 'routine'
  created_at: string
  status: 'listed' | 'matched' | 'completed'
}

function HospitalDashboard() {
  const { user, profile } = useAuth()
  const hospitalProfile = profile as HospitalProfile
  
  const [activeTab, setActiveTab] = useState("pending-requests")
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Data states
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([])
  const [acceptedRequests, setAcceptedRequests] = useState<AcceptedRequest[]>([])
  const [needyRequests, setNeedyRequests] = useState<NeedyRequest[]>([])
  const [completedRequests, setCompletedRequests] = useState<any[]>([])
  
  // ML Matching states
  const [matchingDonors, setMatchingDonors] = useState<Record<string, any[]>>({})
  const [selectedDonor, setSelectedDonor] = useState<Record<string, string>>({})
  
  // Scheduling dialog states
  const [showSchedulingDialog, setShowSchedulingDialog] = useState(false)
  const [schedulingData, setSchedulingData] = useState<{requestId: string, donorId: string, donorName: string} | null>(null)
  const [appointmentDate, setAppointmentDate] = useState('')
  const [appointmentTime, setAppointmentTime] = useState('')
  const [schedulingNotes, setSchedulingNotes] = useState('')
  
  // Stats
  const [stats, setStats] = useState({
    pendingRequests: 0,
    acceptedRequests: 0,
    needyRequests: 0,
    completedRequests: 0
  })

  useEffect(() => {
    loadDashboardData()
    
    // Auto refresh every 60 seconds to avoid rate limiting
    const interval = setInterval(() => {
      loadDashboardData()
    }, 60000)
    
    return () => clearInterval(interval)
  }, [])

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      
      // Load hospital-specific data
      const [pendingData, acceptedData, needyData, completedData] = await Promise.all([
        api.getHospitalPendingRequests().catch(() => []),
        api.getHospitalAcceptedRequests().catch(() => []),
        api.getHospitalNeedyRequests().catch(() => []),
        api.getHospitalCompletedRequests().catch(() => [])
      ])
      
      // Ensure all data is arrays
      const safePendingData = Array.isArray(pendingData) ? pendingData : []
      const safeAcceptedData = Array.isArray(acceptedData) ? acceptedData : []
      const safeNeedyData = Array.isArray(needyData) ? needyData : []
      const safeCompletedData = Array.isArray(completedData) ? completedData : []
      
      setPendingRequests(safePendingData)
      setAcceptedRequests(safeAcceptedData)
      setNeedyRequests(safeNeedyData)
      setCompletedRequests(safeCompletedData)
      
      // Auto-find matching donors only for new pending requests
      safePendingData.forEach(request => {
        if (!matchingDonors[request.id]) {
          findMatchingDonors(request)
        }
      })
      
      // Update stats
      setStats({
        pendingRequests: safePendingData.length,
        acceptedRequests: safeAcceptedData.length,
        needyRequests: safeNeedyData.length,
        completedRequests: safeCompletedData.length
      })
      
    } catch (error) {
      handleApiError(error as Error, "Failed to load dashboard data")
    } finally {
      setIsLoading(false)
    }
  }

  const findMatchingDonors = async (request: PendingRequest) => {
    try {
      const bloodType = request.blood_type_needed || request.blood_type
      
      console.log('🔍 Finding donors for blood type:', bloodType)
      const donors = await api.getAvailableDonors(bloodType)
      console.log('✅ Found donors:', donors.length, donors)
      
      if (donors.length === 0) {
        console.log('❌ No donors available')
        setMatchingDonors(prev => ({ ...prev, [request.id]: [] }))
        return
      }
      
      // Call ML matching API using the api client
      const mlRequest = {
        blood_type: bloodType,
        urgency_level: request.urgency_level,
        units_needed: request.units_needed,
        latitude: hospitalProfile.latitude ? parseFloat(hospitalProfile.latitude.toString()) : undefined,
        longitude: hospitalProfile.longitude ? parseFloat(hospitalProfile.longitude.toString()) : undefined,
        city: hospitalProfile.city
      }
      
      console.log('🤖 Calling ML API with:', mlRequest)
      const data = await api.findMatchingDonors(mlRequest, donors)
      console.log('✅ ML API response:', data)
      setMatchingDonors(prev => ({ ...prev, [request.id]: data.matches || [] }))
    } catch (error) {
      console.error('❌ Error finding donors:', error)
      setMatchingDonors(prev => ({ ...prev, [request.id]: [] }))
    }
  }

  const handleAcceptRequest = async (requestId: string) => {
    try {
      setIsSubmitting(true)
      await api.acceptDonationRequest(requestId)
      showSuccessMessage("Request accepted and listed publicly!")
      loadDashboardData()
    } catch (error) {
      handleApiError(error as Error, "Failed to accept request")
    } finally {
      setIsSubmitting(false)
    }
  }
  
  const handleAssignDonorAndAccept = async (requestId: string, donorId: string) => {
    try {
      setIsSubmitting(true)
      // First assign the donor
      await api.assignDonorToRequest(requestId, donorId)
      
      // Find donor name
      const donors = matchingDonors[requestId] || []
      const donor = donors.find(d => d.id === donorId)
      const donorName = donor ? `${donor.first_name} ${donor.last_name}` : 'Selected Donor'
      
      // Show scheduling dialog
      setSchedulingData({ requestId, donorId, donorName })
      setShowSchedulingDialog(true)
      setIsSubmitting(false)
    } catch (error) {
      handleApiError(error as Error, "Failed to assign donor")
      setIsSubmitting(false)
    }
  }

  const handleScheduleAppointment = async () => {
    if (!schedulingData || !appointmentDate || !appointmentTime) {
      handleApiError(new Error('Please fill in all required fields'), 'Validation Error')
      return
    }

    try {
      setIsSubmitting(true)
      await api.scheduleAppointment(
        schedulingData.requestId,
        schedulingData.donorId,
        appointmentDate,
        appointmentTime,
        schedulingNotes
      )
      showSuccessMessage("Appointment scheduled! Donor and requester have been notified.")
      
      // Reset and close dialog
      setShowSchedulingDialog(false)
      setSchedulingData(null)
      setAppointmentDate('')
      setAppointmentTime('')
      setSchedulingNotes('')
      
      loadDashboardData()
    } catch (error) {
      handleApiError(error as Error, "Failed to schedule appointment")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRejectRequest = async (requestId: string) => {
    try {
      setIsSubmitting(true)
      await api.rejectDonationRequest(requestId)
      showSuccessMessage("Request rejected")
      loadDashboardData()
    } catch (error) {
      handleApiError(error as Error, "Failed to reject request")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAssignHospital = async (needyRequestId: string, donorId: string) => {
    try {
      setIsSubmitting(true)
      await api.assignHospitalForDonation(needyRequestId, donorId)
      showSuccessMessage("Hospital assigned successfully!")
      loadDashboardData()
    } catch (error) {
      handleApiError(error as Error, "Failed to assign hospital")
    } finally {
      setIsSubmitting(false)
    }
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case 'critical': return 'destructive'
      case 'urgent': return 'orange'
      case 'routine': return 'default'
      default: return 'secondary'
    }
  }

  const getDaysRemainingColor = (days: number) => {
    if (days <= 1) return 'destructive'
    if (days <= 2) return 'orange'
    return 'default'
  }

  const formatTimeRemaining = (days: number) => {
    if (days < 0) return 'Expired'
    if (days < 1) return `${Math.floor(days * 24)} hours`
    return `${days} days`
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading dashboard...</span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="container mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
              <Hospital className="h-8 w-8 text-blue-600" />
              {hospitalProfile?.hospital_name || "Hospital Dashboard"}
            </h1>
            <p className="text-gray-600 mt-2">
              Manage donation requests and coordinate with donors
            </p>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-0 shadow-sm bg-white">
            <CardContent className="p-6 bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pending Requests</p>
                  <p className="text-3xl font-bold text-orange-600">{stats.pendingRequests}</p>
                </div>
                <Clock className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-white">
            <CardContent className="p-6 bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Accepted Requests</p>
                  <p className="text-3xl font-bold text-green-600">{stats.acceptedRequests}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-white">
            <CardContent className="p-6 bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Needy Requests</p>
                  <p className="text-3xl font-bold text-red-600">{stats.needyRequests}</p>
                </div>
                <Users className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm bg-white">
            <CardContent className="p-6 bg-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed</p>
                  <p className="text-3xl font-bold text-blue-600">{stats.completedRequests}</p>
                </div>
                <Activity className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="pending-requests" className="flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Pending Requests ({stats.pendingRequests})
            </TabsTrigger>
            <TabsTrigger value="accepted-requests" className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              For Donors ({stats.acceptedRequests})
            </TabsTrigger>
            <TabsTrigger value="needy-requests" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Needy Requests ({stats.needyRequests})
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              History ({stats.completedRequests})
            </TabsTrigger>
          </TabsList>

          {/* Pending Requests Tab */}
          <TabsContent value="pending-requests">
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="bg-white">
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <Timer className="h-5 w-5" />
                  Pending Donation Requests
                </CardTitle>
                <CardDescription className="text-gray-600">
                  Review and accept/reject donation requests within 5 days. Auto-rejection after deadline.
                </CardDescription>
              </CardHeader>
              <CardContent className="bg-white">
                {pendingRequests.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No pending requests at the moment</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {pendingRequests.map((request) => {
                      const requestMatches = matchingDonors[request.id] || null
                      const hasMatches = requestMatches && requestMatches.length > 0
                      
                      return (
                        <Card key={request.id} className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white border-l-4 border-l-orange-500">
                          <CardContent className="p-4">
                            <div className="space-y-4">
                              {/* Request Header */}
                              <div className="flex justify-between items-start">
                                <div className="space-y-3 flex-1">
                                  <div className="flex items-center gap-3 flex-wrap">
                                    <h3 className="font-semibold text-xl text-gray-900">{request.patient_name}</h3>
                                    <Badge variant={getUrgencyColor(request.urgency_level)} className="font-medium">
                                      {request.urgency_level?.toUpperCase() || 'N/A'}
                                    </Badge>
                                    {request.required_by && (
                                      <Badge variant={getDaysRemainingColor(
                                        Math.ceil((new Date(request.required_by).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                                      )} className="font-medium">
                                        {formatTimeRemaining(
                                          Math.ceil((new Date(request.required_by).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                                        )} remaining
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                    <div>
                                      <p className="text-gray-500 text-xs font-medium uppercase mb-1">Blood Type</p>
                                      <p className="font-bold text-lg text-red-600">{request.blood_type_needed || request.blood_type || 'N/A'}</p>
                                    </div>
                                    <div>
                                      <p className="text-gray-500 text-xs font-medium uppercase mb-1">Units Needed</p>
                                      <p className="font-semibold text-gray-900 text-lg">{request.units_needed || 0}</p>
                                    </div>
                                    <div>
                                      <p className="text-gray-500 text-xs font-medium uppercase mb-1">Patient Age</p>
                                      <p className="font-semibold text-gray-900">{request.patient_age || 'N/A'} years</p>
                                    </div>
                                    <div>
                                      <p className="text-gray-500 text-xs font-medium uppercase mb-1">Contact</p>
                                      <p className="font-semibold text-gray-900">{request.contact_person || 'N/A'}</p>
                                      {request.contact_phone && (
                                        <p className="text-xs text-gray-600">{request.contact_phone}</p>
                                      )}
                                    </div>
                                  </div>

                                  {request.case_description && (
                                    <div className="bg-red-50 p-3 rounded-lg border border-red-100">
                                      <p className="text-gray-700 text-xs font-medium uppercase mb-1">Medical Reason</p>
                                      <p className="text-sm text-gray-900 font-medium">{request.case_description}</p>
                                    </div>
                                  )}

                                  {(request.first_name || request.last_name) && (
                                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                                      <p className="text-gray-700 text-xs font-medium uppercase mb-1">Requester</p>
                                      <p className="text-sm text-gray-900 font-semibold">{request.first_name} {request.last_name}</p>
                                      {request.requester_email && (
                                        <p className="text-xs text-gray-600">{request.requester_email}</p>
                                      )}
                                      {request.requester_phone && (
                                        <p className="text-xs text-gray-600">{request.requester_phone}</p>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* ML Matching Donors Section */}
                              {requestMatches === null ? (
                                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                                  <div className="flex items-center justify-center gap-2">
                                    <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                                    <p className="text-blue-800 font-medium">Finding matching donors with AI...</p>
                                  </div>
                                </div>
                              ) : hasMatches ? (
                                <div className="bg-green-50 border border-green-200 p-4 rounded-lg space-y-3">
                                  <div className="flex items-center gap-2">
                                    <Heart className="h-5 w-5 text-green-600" />
                                    <p className="font-semibold text-green-800">
                                      {requestMatches.length} Matching Donors Found (AI Ranked)
                                    </p>
                                  </div>
                                  
                                  {/* Top 3 Matching Donors */}
                                  <div className="space-y-2">
                                    {requestMatches.slice(0, 3).map((match, index) => (
                                      <div 
                                        key={match.donor.id} 
                                        className={`bg-white p-3 rounded border ${
                                          selectedDonor[request.id] === match.donor.id 
                                            ? 'border-blue-500 ring-2 ring-blue-200' 
                                            : 'border-gray-200'
                                        } cursor-pointer hover:border-blue-300 transition-all`}
                                        onClick={() => setSelectedDonor(prev => ({ ...prev, [request.id]: match.donor.id }))}
                                      >
                                        <div className="flex items-center justify-between">
                                          <div className="flex-1">
                                            <div className="flex items-center gap-3">
                                              <Badge variant={index === 0 ? "default" : "secondary"} className="font-bold">
                                                #{index + 1}
                                              </Badge>
                                              <span className="font-semibold text-gray-900">
                                                {match.donor.first_name} {match.donor.last_name}
                                              </span>
                                              <Badge variant="outline" className="bg-yellow-50 border-yellow-300 text-gray-900 font-semibold">
                                                {match.matchScore}% Match
                                              </Badge>
                                              <span className="text-sm text-gray-700 font-medium">
                                                {match.distance} km away
                                              </span>
                                            </div>
                                            <div className="text-xs text-gray-600 font-medium mt-1 flex gap-4">
                                              <span>Phone: {match.donor.phone}</span>
                                              <span>Blood: {match.donor.blood_type}</span>
                                              <span>Donations: {match.donor.total_donations}</span>
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="bg-amber-50 border border-amber-200 p-4 rounded-lg">
                                  <div className="flex items-center gap-2 text-amber-800">
                                    <AlertTriangle className="h-5 w-5" />
                                    <p className="font-medium">No matching donors available</p>
                                  </div>
                                  <p className="text-sm text-amber-700 mt-1">
                                    You can still accept this request to list it publicly for donors to see.
                                  </p>
                                </div>
                              )}

                              {/* Action Buttons */}
                              <div className="flex gap-2 pt-2">
                                {hasMatches && selectedDonor[request.id] ? (
                                  <Button 
                                    onClick={() => handleAssignDonorAndAccept(request.id.toString(), selectedDonor[request.id])}
                                    disabled={isSubmitting}
                                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                                  >
                                    <UserCheck className="h-4 w-4 mr-1" />
                                    Assign Selected Donor & Accept
                                  </Button>
                                ) : null}
                                
                                <Button 
                                  onClick={() => handleAcceptRequest(request.id.toString())}
                                  disabled={isSubmitting}
                                  variant={hasMatches && selectedDonor[request.id] ? "outline" : "default"}
                                  className={hasMatches && selectedDonor[request.id] ? "border-gray-400 text-gray-800 hover:bg-gray-100 font-semibold" : "bg-green-600 hover:bg-green-700 text-white font-semibold"}
                                >
                                  <CheckCircle className="h-4 w-4 mr-1" />
                                  {hasMatches ? "Just Accept (List Publicly)" : "Accept & List Publicly"}
                                </Button>
                                
                                <Button 
                                  variant="destructive"
                                  onClick={() => handleRejectRequest(request.id.toString())}
                                  disabled={isSubmitting}
                                  className="bg-red-600 hover:bg-red-700 text-white font-semibold"
                                >
                                  <XCircle className="h-4 w-4 mr-1" />
                                  Reject
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Accepted Requests (For Donors) Tab */}
          <TabsContent value="accepted-requests">
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="bg-white">
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <UserCheck className="h-5 w-5" />
                  Accepted Requests - Available for Donors
                </CardTitle>
                <CardDescription className="text-gray-600">
                  These requests are now visible to donors and can be fulfilled.
                </CardDescription>
              </CardHeader>
              <CardContent className="bg-white">
                {acceptedRequests.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <UserCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No accepted requests yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {acceptedRequests.map((request) => (
                      <Card key={request.id} className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white border-l-4 border-l-green-500">
                        <CardContent className="p-4">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <h3 className="font-semibold text-lg">{request.patient_name}</h3>
                                <Badge variant="outline" className="bg-green-50">
                                  Accepted on {new Date(request.accepted_date).toLocaleDateString()}
                                </Badge>
                                <Badge variant={getUrgencyColor(request.urgency_level)}>
                                  {request.urgency_level}
                                </Badge>
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-gray-600">Blood Type</p>
                                <p className="font-medium text-red-600">{request.blood_type}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Units Needed</p>
                                <p className="font-medium">{request.units_needed}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Department</p>
                                <p className="font-medium">{request.department}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Required By</p>
                                <p className="font-medium">{new Date(request.required_by).toLocaleDateString()}</p>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Needy Requests Tab */}
          <TabsContent value="needy-requests">
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="bg-white">
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <Users className="h-5 w-5" />
                  Needy Requests - Hospital Assignment
                </CardTitle>
                <CardDescription className="text-gray-600">
                  Assign hospitals for needy individuals who have found donors.
                </CardDescription>
              </CardHeader>
              <CardContent className="bg-white">
                {needyRequests.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No needy requests requiring hospital assignment</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {needyRequests.map((request) => (
                      <Card key={request.id} className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white border-l-4 border-l-blue-500">
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-2">
                              <div className="flex items-center gap-4">
                                <h3 className="font-semibold text-lg">{request.name}</h3>
                                <Badge variant={getUrgencyColor(request.urgency)}>
                                  {request.urgency}
                                </Badge>
                                <Badge variant="outline">
                                  {request.status}
                                </Badge>
                              </div>
                              
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                <div>
                                  <p className="text-gray-600">Blood Type</p>
                                  <p className="font-medium text-red-600">{request.blood_type}</p>
                                </div>
                                <div>
                                  <p className="text-gray-600">Units Needed</p>
                                  <p className="font-medium">{request.units_needed}</p>
                                </div>
                                <div>
                                  <p className="text-gray-600">Location</p>
                                  <p className="font-medium">{request.location}</p>
                                </div>
                                <div>
                                  <p className="text-gray-600">Phone</p>
                                  <p className="font-medium">{request.phone}</p>
                                </div>
                              </div>

                              <div>
                                <p className="text-gray-600 text-sm">Medical Reason</p>
                                <p className="text-sm">{request.medical_reason}</p>
                              </div>
                            </div>

                            {request.status === 'listed' && (
                              <Button 
                                onClick={() => handleAssignHospital(request.id, 'donor-id')}
                                disabled={isSubmitting}
                                className="bg-blue-600 hover:bg-blue-700"
                              >
                                <MapPin className="h-4 w-4 mr-1" />
                                Assign Hospital
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            <Card className="border-0 shadow-sm bg-white">
              <CardHeader className="bg-white">
                <CardTitle className="flex items-center gap-2 text-gray-900">
                  <Activity className="h-5 w-5" />
                  Completed Requests History
                </CardTitle>
                <CardDescription className="text-gray-600">
                  View all completed donation requests and their details.
                </CardDescription>
              </CardHeader>
              <CardContent className="bg-white">
                {completedRequests.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No completed requests yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {completedRequests.map((request) => (
                      <Card key={request.id} className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white border-l-4 border-l-blue-500">
                        <CardContent className="p-4">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <h3 className="font-semibold text-lg">{request.patient_name}</h3>
                                <Badge variant="outline" className="bg-blue-50">
                                  Completed
                                </Badge>
                                <Badge variant={getUrgencyColor(request.urgency_level)}>
                                  {request.urgency_level}
                                </Badge>
                              </div>
                              <span className="text-sm text-gray-500">
                                {new Date(request.completed_at || request.updated_at).toLocaleDateString()}
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <p className="text-gray-600">Blood Type</p>
                                <p className="font-medium text-red-600">{request.blood_type_needed}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Units</p>
                                <p className="font-medium">{request.units_needed}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Department</p>
                                <p className="font-medium">{request.department || 'N/A'}</p>
                              </div>
                              <div>
                                <p className="text-gray-600">Status</p>
                                <p className="font-medium text-green-600">{request.status}</p>
                              </div>
                            </div>

                            {request.donor_name && (
                              <div className="bg-green-50 p-3 rounded-lg">
                                <p className="text-sm font-medium text-green-800">Donor Information</p>
                                <div className="grid grid-cols-2 gap-2 mt-2 text-sm">
                                  <p><strong>Name:</strong> {request.donor_name}</p>
                                  <p><strong>Phone:</strong> {request.donor_phone}</p>
                                </div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Scheduling Dialog */}
      <Dialog open={showSchedulingDialog} onOpenChange={setShowSchedulingDialog}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-gray-900">Schedule Donation Appointment</DialogTitle>
            <DialogDescription className="text-gray-600">
              Set the date and time for {schedulingData?.donorName} to donate blood
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="appointment-date" className="text-gray-900 font-medium">Appointment Date *</Label>
              <Input
                id="appointment-date"
                type="date"
                value={appointmentDate}
                onChange={(e) => setAppointmentDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                required
                className="bg-white border-gray-300 text-gray-900 font-medium [&::-webkit-calendar-picker-indicator]:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="appointment-time" className="text-gray-900 font-medium">Appointment Time *</Label>
              <Input
                id="appointment-time"
                type="time"
                value={appointmentTime}
                onChange={(e) => setAppointmentTime(e.target.value)}
                required
                className="bg-white border-gray-300 text-gray-900 font-medium [&::-webkit-calendar-picker-indicator]:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scheduling-notes" className="text-gray-900 font-medium">Additional Notes</Label>
              <Textarea
                id="scheduling-notes"
                placeholder="Any special instructions or requirements for the donor..."
                value={schedulingNotes}
                onChange={(e) => setSchedulingNotes(e.target.value)}
                rows={3}
                className="bg-white border-gray-300 text-gray-900 placeholder:text-gray-400"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setShowSchedulingDialog(false)}
              disabled={isSubmitting}
              className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </Button>
            <Button
              onClick={handleScheduleAppointment}
              disabled={isSubmitting || !appointmentDate || !appointmentTime}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scheduling...
                </>
              ) : (
                <>
                  <Calendar className="mr-2 h-4 w-4" />
                  Schedule Appointment
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default withAuth(HospitalDashboard, ['hospital'])
