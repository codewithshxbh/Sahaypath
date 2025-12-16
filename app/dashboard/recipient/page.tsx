"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { useAuth } from "@/lib/auth-context"
import { api, handleApiError, getNearbyHospitals, createRecipientRequest } from "@/lib/api"
import { toast } from "sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Heart,
  Plus,
  Clock,
  MapPin,
  Phone,
  User,
  Users,
  AlertTriangle,
  CheckCircle,
  Search,
  Filter,
  Bell,
  Calendar,
  Droplets,
} from "lucide-react"
import Link from "next/link"

const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
const urgencyLevels = [
  { value: "critical", label: "Critical (Within 2 hours)", color: "destructive" },
  { value: "urgent", label: "Urgent (Within 24 hours)", color: "orange" },
  { value: "moderate", label: "Moderate (Within 3 days)", color: "yellow" },
  { value: "routine", label: "Routine (Within 1 week)", color: "green" },
]

// Interface definitions for recipient data
interface RecipientRequest {
  id: string
  type: string
  bloodType: string
  urgency: string
  status: string
  location: string
  requestedDate: string
  requiredBy: string
  matches?: number
  description: string
  patientName?: string
  patientAge?: string
  contactPhone?: string
}

interface DonorMatch {
  id: string
  name: string
  bloodType: string
  distance: string
  lastDonation?: string
  rating?: number
  donations?: number
  available: boolean
  phone?: string
}

// Demo data for presentation purposes
const demoRequests: RecipientRequest[] = [
  {
    id: "REQ001",
    type: "Blood Donation",
    bloodType: "O-",
    urgency: "critical",
    status: "active",
    location: "AIIMS, New Delhi",
    requestedDate: "2024-12-01",
    requiredBy: "2024-12-02",
    matches: 12,
    description: "Emergency surgery required for accident victim. Patient is in critical condition and needs immediate blood transfusion.",
    patientName: "Emergency Patient",
    patientAge: "45",
    contactPhone: "+91 98765 43210"
  },
  {
    id: "REQ002",
    type: "Platelet Donation",
    bloodType: "B+",
    urgency: "urgent",
    status: "matched",
    location: "Apollo Hospital, Mumbai",
    requestedDate: "2024-11-30",
    requiredBy: "2024-12-03",
    matches: 5,
    description: "Cancer patient undergoing chemotherapy requires platelet transfusion to continue treatment safely.",
    patientName: "Cancer Patient",
    patientAge: "38",
    contactPhone: "+91 87654 32109"
  },
  {
    id: "REQ003",
    type: "Blood Donation",
    bloodType: "A+",
    urgency: "moderate",
    status: "completed",
    location: "Fortis Hospital, Bangalore",
    requestedDate: "2024-11-28",
    requiredBy: "2024-12-01",
    matches: 8,
    description: "Scheduled surgery preparation. Patient needs blood reserves for upcoming cardiac procedure.",
    patientName: "Scheduled Patient",
    patientAge: "62",
    contactPhone: "+91 76543 21098"
  },
  {
    id: "REQ004",
    type: "Blood Donation",
    bloodType: "AB+",
    urgency: "routine",
    status: "active",
    location: "Max Hospital, Delhi",
    requestedDate: "2024-11-29",
    requiredBy: "2024-12-05",
    matches: 3,
    description: "Routine blood requirement for thalassemia patient's regular transfusion schedule.",
    patientName: "Thalassemia Patient",
    patientAge: "22",
    contactPhone: "+91 65432 10987"
  }
]

const demoMatches: DonorMatch[] = [
  {
    id: "DON001",
    name: "Rajesh Kumar",
    bloodType: "O-",
    distance: "2.5 km",
    lastDonation: "2024-10-15",
    rating: 4.9,
    donations: 12,
    available: true,
    phone: "+91 98765 43210",
  },
  {
    id: "DON002",
    name: "Priya Sharma",
    bloodType: "O-",
    distance: "4.1 km",
    lastDonation: "2024-11-20",
    rating: 4.8,
    donations: 8,
    available: true,
    phone: "+91 87654 32109",
  },
  {
    id: "DON003",
    name: "Amit Singh",
    bloodType: "O-",
    distance: "6.3 km",
    lastDonation: "2024-09-10",
    rating: 4.7,
    donations: 15,
    available: true,
    phone: "+91 76543 21098",
  },
  {
    id: "DON004",
    name: "Neha Patel",
    bloodType: "B+",
    distance: "3.2 km",
    lastDonation: "2024-11-01",
    rating: 4.9,
    donations: 6,
    available: true,
    phone: "+91 65432 10987",
  }
]

export default function RecipientDashboard() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState("overview")
  const [isNewRequestOpen, setIsNewRequestOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Real data states
  const [requests, setRequests] = useState<RecipientRequest[]>([])
  const [matches, setMatches] = useState<DonorMatch[]>([])
  const [appointments, setAppointments] = useState<any[]>([])
  const [stats, setStats] = useState({
    totalRequests: 0,
    activeRequests: 0,
    matchedRequests: 0,
    completedRequests: 0
  })
  const [nearbyHospitals, setNearbyHospitals] = useState<any[]>([])
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>("")
  const [isFetchingHospitals, setIsFetchingHospitals] = useState(false)
  
  const [newRequest, setNewRequest] = useState({
    type: "",
    bloodType: "",
    urgency: "",
    city: "",
    district: "",
    state: "",
    pincode: "",
    requiredBy: "",
    description: "",
    patientName: "",
    patientAge: "",
    contactPerson: "",
    contactPhone: "",
  })

  // Load recipient data on component mount
  useEffect(() => {
    loadRecipientData()
  }, [])

  const loadRecipientData = async () => {
    try {
      setIsLoading(true)
      // Load appointments
      const appointmentData = await api.getRequesterAppointments()
      setAppointments(appointmentData)
      
      // Update stats
      setStats(prev => ({
        ...prev,
        totalRequests: requests.length,
        activeRequests: requests.filter(r => r.status === 'active').length,
        matchedRequests: requests.filter(r => r.status === 'matched').length,
        completedRequests: requests.filter(r => r.status === 'completed').length
      }))
    } catch (error) {
      console.error('Failed to load recipient data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch nearby hospitals when location and blood type are provided
  useEffect(() => {
    const fetchHospitals = async () => {
      if (newRequest.city && newRequest.district && newRequest.state && newRequest.bloodType) {
        setIsFetchingHospitals(true)
        try {
          const hospitals = await getNearbyHospitals(
            newRequest.city,
            newRequest.district,
            newRequest.state,
            newRequest.bloodType
          ) as any[]
          setNearbyHospitals(hospitals)
          if (hospitals.length > 0) {
            // Auto-select the first (closest) hospital
            setSelectedHospitalId(hospitals[0].id)
          }
        } catch (error) {
          console.error("Failed to fetch nearby hospitals:", error)
          setNearbyHospitals([])
        } finally {
          setIsFetchingHospitals(false)
        }
      } else {
        setNearbyHospitals([])
        setSelectedHospitalId("")
      }
    }

    // Debounce the hospital fetch
    const timeoutId = setTimeout(fetchHospitals, 500)
    return () => clearTimeout(timeoutId)
  }, [newRequest.city, newRequest.district, newRequest.state, newRequest.bloodType])

  const loadRecipientData = async () => {
    try {
      setIsLoading(true)
      
      // Simulate API loading delay for demo
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      // Use demo data for presentation
      setRequests(demoRequests)
      setMatches(demoMatches)
      
      // Calculate stats from demo data
      const totalRequests = demoRequests.length
      const activeRequests = demoRequests.filter(r => r.status === 'active').length
      const matchedRequests = demoRequests.filter(r => r.status === 'matched').length
      const completedRequests = demoRequests.filter(r => r.status === 'completed').length
      
      setStats({
        totalRequests,
        activeRequests,
        matchedRequests,
        completedRequests
      })
      
    } catch (error) {
      handleApiError(error as Error, "Failed to load recipient data")
    } finally {
      setIsLoading(false)
    }
  }

  const handleNewRequestSubmit = async () => {
    if (!user) {
      toast.error("Please sign in to submit a request")
      return
    }

    if (!newRequest.type || !newRequest.bloodType || !newRequest.urgency || !newRequest.description) {
      toast.error("Please fill in all required fields")
      return
    }

    if (!selectedHospitalId) {
      toast.error("Please select a hospital to send your request to")
      return
    }

    console.log('Form data:', newRequest)
    console.log('Selected hospital:', selectedHospitalId)

    setIsSubmitting(true)
    try {
      const requestPayload = {
        hospitalId: selectedHospitalId,
        bloodType: newRequest.bloodType,
        patientName: newRequest.patientName || 'Patient',
        patientAge: parseInt(newRequest.patientAge) || 0,
        unitsNeeded: 1,
        urgency: newRequest.urgency,
        medicalReason: newRequest.description,
        requiredBy: newRequest.requiredBy || new Date().toISOString(),
        contactPerson: newRequest.contactPerson || user.name || 'Contact',
        contactPhone: newRequest.contactPhone || user.phone || '0000000000',
      }
      
      console.log('Sending request payload:', requestPayload)
      
      // Submit request to selected hospital
      const response = await createRecipientRequest(requestPayload)
      
      console.log('Request submitted successfully:', response)
      toast.success("Request submitted successfully! The hospital will review your request.")
      setIsNewRequestOpen(false)
      
      // Reset form
      setNewRequest({
        type: "",
        bloodType: "",
        urgency: "",
        city: "",
        district: "",
        state: "",
        pincode: "",
        requiredBy: "",
        description: "",
        patientName: "",
        patientAge: "",
        contactPerson: "",
        contactPhone: "",
      })
      setNearbyHospitals([])
      setSelectedHospitalId("")
      
      // Reload data
      loadRecipientData()
      
    } catch (error: any) {
      console.error('Failed to submit request:', error)
      const errorMessage = error?.message || error?.toString() || 'Failed to submit request'
      toast.error(`Error: ${errorMessage}`)
      alert(`Debug Error Details:\n${JSON.stringify(error, null, 2)}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "critical":
        return "destructive"
      case "urgent":
        return "orange"
      case "moderate":
        return "yellow"
      case "routine":
        return "secondary"
      default:
        return "secondary"
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "primary"
      case "matched":
        return "accent"
      case "completed":
        return "secondary"
      case "cancelled":
        return "destructive"
      default:
        return "secondary"
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <Heart className="h-8 w-8 text-primary" />
              <span className="text-2xl font-bold text-foreground">सहायPath</span>
            </Link>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm">
                <Bell className="h-4 w-4 mr-2" />
                Notifications
              </Button>
              <Button variant="outline" size="sm">
                <User className="h-4 w-4 mr-2" />
                Profile
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-balance">Recipient Dashboard</h1>
              <p className="text-muted-foreground">
                Manage your donation requests and find help when you need it most.
              </p>
            </div>
            <Dialog open={isNewRequestOpen} onOpenChange={setIsNewRequestOpen}>
              <DialogTrigger asChild>
                <Button className="bg-accent hover:bg-accent/90">
                  <Plus className="mr-2 h-4 w-4" />
                  New Request
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Donation Request</DialogTitle>
                  <DialogDescription>
                    Fill out the details below to request help from our donor community.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="type">Donation Type *</Label>
                      <Select
                        value={newRequest.type}
                        onValueChange={(value) => setNewRequest((prev) => ({ ...prev, type: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select donation type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="blood">Blood Donation</SelectItem>
                          <SelectItem value="platelet">Platelet Donation</SelectItem>
                          <SelectItem value="plasma">Plasma Donation</SelectItem>
                          <SelectItem value="organ">Organ Donation</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bloodType">Blood Type *</Label>
                      <Select
                        value={newRequest.bloodType}
                        onValueChange={(value) => setNewRequest((prev) => ({ ...prev, bloodType: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select blood type" />
                        </SelectTrigger>
                        <SelectContent>
                          {bloodTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="urgency">Urgency Level *</Label>
                      <Select
                        value={newRequest.urgency}
                        onValueChange={(value) => setNewRequest((prev) => ({ ...prev, urgency: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select urgency" />
                        </SelectTrigger>
                        <SelectContent>
                          {urgencyLevels.map((level) => (
                            <SelectItem key={level.value} value={level.value}>
                              {level.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="requiredBy">Required By *</Label>
                      <Input
                        id="requiredBy"
                        type="datetime-local"
                        value={newRequest.requiredBy}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, requiredBy: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City *</Label>
                      <Input
                        id="city"
                        value={newRequest.city}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, city: e.target.value }))}
                        placeholder="Enter city"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="district">District *</Label>
                      <Input
                        id="district"
                        value={newRequest.district}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, district: e.target.value }))}
                        placeholder="Enter district"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="state">State *</Label>
                      <Input
                        id="state"
                        value={newRequest.state}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, state: e.target.value }))}
                        placeholder="Enter state"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pincode">Pincode *</Label>
                      <Input
                        id="pincode"
                        value={newRequest.pincode}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, pincode: e.target.value }))}
                        placeholder="Enter pincode"
                      />
                    </div>
                  </div>

                  {/* Hospital Selection Section */}
                  {(nearbyHospitals.length > 0 || isFetchingHospitals) && (
                    <div className="space-y-2 border-t pt-4">
                      <Label htmlFor="hospital">Select Hospital *</Label>
                      {isFetchingHospitals ? (
                        <div className="flex items-center justify-center p-4 text-sm text-muted-foreground">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                          Finding nearby hospitals...
                        </div>
                      ) : (
                        <>
                          <Select
                            value={selectedHospitalId}
                            onValueChange={setSelectedHospitalId}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select a hospital" />
                            </SelectTrigger>
                            <SelectContent>
                              {nearbyHospitals.map((hospital) => (
                                <SelectItem key={hospital.id} value={hospital.id}>
                                  <div className="flex flex-col">
                                    <span className="font-medium">{hospital.name}</span>
                                    <span className="text-xs text-muted-foreground">
                                      {hospital.city}, {hospital.district} - {hospital.proximity_score === 1 ? 'Same City' : hospital.proximity_score === 2 ? 'Same District' : 'Same State'}
                                    </span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground mt-1">
                            {nearbyHospitals.length} hospital(s) found nearby. Closest hospitals are shown first.
                          </p>
                        </>
                      )}
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="patientName">Patient Name *</Label>
                      <Input
                        id="patientName"
                        value={newRequest.patientName}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, patientName: e.target.value }))}
                        placeholder="Enter patient name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="patientAge">Patient Age *</Label>
                      <Input
                        id="patientAge"
                        type="number"
                        value={newRequest.patientAge}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, patientAge: e.target.value }))}
                        placeholder="Enter age"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="contactPerson">Contact Person *</Label>
                      <Input
                        id="contactPerson"
                        value={newRequest.contactPerson}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, contactPerson: e.target.value }))}
                        placeholder="Your name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="contactPhone">Contact Phone *</Label>
                      <Input
                        id="contactPhone"
                        value={newRequest.contactPhone}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, contactPhone: e.target.value }))}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Medical Details *</Label>
                    <Textarea
                      id="description"
                      value={newRequest.description}
                      onChange={(e) => setNewRequest((prev) => ({ ...prev, description: e.target.value }))}
                      placeholder="Provide details about the medical condition and why donation is needed"
                      rows={4}
                    />
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsNewRequestOpen(false)} disabled={isSubmitting}>
                      Cancel
                    </Button>
                    <Button onClick={handleNewRequestSubmit} className="bg-accent hover:bg-accent/90" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Submitting...
                        </>
                      ) : (
                        "Submit Request"
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Requests</p>
                  <p className="text-2xl font-bold text-primary">2</p>
                </div>
                <Clock className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Matches</p>
                  <p className="text-2xl font-bold text-accent">17</p>
                </div>
                <Heart className="h-8 w-8 text-accent" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-secondary-foreground">1</p>
                </div>
                <CheckCircle className="h-8 w-8 text-secondary-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Response Time</p>
                  <p className="text-2xl font-bold text-chart-2">2.5h</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-chart-2" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">My Requests</TabsTrigger>
            <TabsTrigger value="appointments">
              <Calendar className="h-4 w-4 mr-2" />
              Appointments
              {appointments.length > 0 && (
                <Badge className="ml-2 bg-red-500">{appointments.length}</Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="matches">Available Matches</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Active Requests</h2>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm">
                  <Filter className="h-4 w-4 mr-2" />
                  Filter
                </Button>
                <Button variant="outline" size="sm">
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </Button>
              </div>
            </div>

            <div className="grid gap-6">
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-muted-foreground">Loading requests...</p>
                </div>
              ) : requests.length === 0 ? (
                <div className="text-center py-12">
                  <Heart className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No active requests</h3>
                  <p className="text-muted-foreground mb-4">Create your first donation request to get started</p>
                  <Button onClick={() => setIsNewRequestOpen(true)} className="bg-accent hover:bg-accent/90">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Request
                  </Button>
                </div>
              ) : (
                requests
                  .filter((req: RecipientRequest) => req.status === "active" || req.status === "matched")
                  .map((request: RecipientRequest) => (
                  <Card key={request.id} className="border-l-4 border-l-primary">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <Droplets className="h-5 w-5 text-primary" />
                            {request.type} - {request.bloodType}
                            <Badge variant={getUrgencyColor(request.urgency) as any}>
                              {urgencyLevels.find((u) => u.value === request.urgency)?.label.split(" ")[0]}
                            </Badge>
                          </CardTitle>
                          <CardDescription>Request ID: {request.id}</CardDescription>
                        </div>
                        <Badge variant={getStatusColor(request.status) as any}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-4 mb-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          {request.location}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          Required by: {new Date(request.requiredBy).toLocaleDateString()}
                        </div>
                      </div>
                      <p className="text-sm mb-4">{request.description}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <span className="text-sm font-medium text-accent">
                            {request.matches} potential matches found
                          </span>
                        </div>
                        <div className="flex space-x-2">
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                          <Button size="sm" className="bg-accent hover:bg-accent/90">
                            Contact Matches
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="appointments" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Scheduled Appointments</h2>
            </div>

            <div className="grid gap-6">
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-muted-foreground">Loading appointments...</p>
                </div>
              ) : appointments.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No scheduled appointments</h3>
                  <p className="text-muted-foreground">Your donation appointments will appear here once scheduled</p>
                </div>
              ) : (
                appointments.map((appointment) => (
                  <Card key={appointment.id} className="border-l-4 border-l-green-500">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <Calendar className="h-5 w-5 text-green-600" />
                            {appointment.hospital_name}
                            <Badge variant={appointment.status === 'scheduled' ? 'default' : 'secondary'}>
                              {appointment.status}
                            </Badge>
                          </CardTitle>
                          <CardDescription>
                            {new Date(appointment.appointment_date).toLocaleDateString()} at {appointment.appointment_time}
                          </CardDescription>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <div className="flex items-start gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <div>
                              <p className="text-sm font-medium">Hospital Address</p>
                              <p className="text-sm text-muted-foreground">{appointment.hospital_address}</p>
                              <p className="text-sm text-muted-foreground">{appointment.hospital_city}</p>
                            </div>
                          </div>
                          <div className="flex items-start gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <div>
                              <p className="text-sm font-medium">Contact</p>
                              <p className="text-sm text-muted-foreground">{appointment.contact_person_name}</p>
                              <p className="text-sm text-muted-foreground">{appointment.hospital_phone}</p>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-3">
                          {appointment.donor_first_name && (
                            <div className="flex items-start gap-2">
                              <User className="h-4 w-4 text-muted-foreground mt-0.5" />
                              <div>
                                <p className="text-sm font-medium">Donor</p>
                                <p className="text-sm text-muted-foreground">
                                  {appointment.donor_first_name} {appointment.donor_last_name}
                                </p>
                                <p className="text-sm text-muted-foreground">{appointment.donor_phone}</p>
                              </div>
                            </div>
                          )}
                          <div className="flex items-start gap-2">
                            <Droplets className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <div>
                              <p className="text-sm font-medium">Request Details</p>
                              <p className="text-sm text-muted-foreground">
                                Blood Type: {appointment.blood_type} • {appointment.units_needed} unit(s)
                              </p>
                              <p className="text-sm text-muted-foreground">
                                Urgency: <Badge variant="outline" className="ml-1">{appointment.urgency}</Badge>
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                      {appointment.notes && (
                        <div className="bg-blue-50 p-3 rounded-lg">
                          <p className="text-sm font-medium text-blue-900 mb-1">Additional Notes</p>
                          <p className="text-sm text-blue-700">{appointment.notes}</p>
                        </div>
                      )}
                      {appointment.medical_reason && (
                        <div className="bg-yellow-50 p-3 rounded-lg">
                          <p className="text-sm font-medium text-yellow-900 mb-1">Medical Reason</p>
                          <p className="text-sm text-yellow-700">{appointment.medical_reason}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="matches" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Available Donors</h2>
              <div className="flex items-center space-x-2">
                <Select defaultValue="distance">
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="distance">Sort by Distance</SelectItem>
                    <SelectItem value="rating">Sort by Rating</SelectItem>
                    <SelectItem value="donations">Sort by Donations</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-muted-foreground">Loading matches...</p>
                </div>
              ) : matches.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No matches found</h3>
                  <p className="text-muted-foreground">Create a request to find compatible donors in your area</p>
                </div>
              ) : (
                matches.map((donor) => (
                <Card key={donor.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <User className="h-5 w-5 text-primary" />
                          {donor.name}
                          <Badge variant="secondary">{donor.bloodType}</Badge>
                        </CardTitle>
                        <CardDescription>
                          {donor.distance} away • {donor.donations} donations
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-medium">{donor.rating}</span>
                        <span className="text-yellow-500">★</span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Last Donation:</span>
                        <span>{donor.lastDonation ? new Date(donor.lastDonation).toLocaleDateString() : 'N/A'}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Availability:</span>
                        <Badge variant={donor.available ? "secondary" : "destructive"}>
                          {donor.available ? "Available" : "Unavailable"}
                        </Badge>
                      </div>
                      <div className="flex space-x-2 pt-2">
                        <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                          <Phone className="h-4 w-4 mr-2" />
                          Call
                        </Button>
                        <Button size="sm" className="flex-1 bg-accent hover:bg-accent/90">
                          Send Request
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            <h2 className="text-2xl font-semibold">Request History</h2>

            <div className="grid gap-4">
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-2 text-muted-foreground">Loading history...</p>
                </div>
              ) : requests.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No history available</h3>
                  <p className="text-muted-foreground">Your completed requests will appear here</p>
                </div>
              ) : (
                requests.map((request: RecipientRequest) => (
                <Card key={request.id} className={`${request.status === "completed" ? "bg-muted/30" : ""}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div>
                          <p className="font-medium">
                            {request.type} - {request.bloodType}
                          </p>
                          <p className="text-sm text-muted-foreground">{request.location}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={getStatusColor(request.status) as any}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </Badge>
                        <p className="text-sm text-muted-foreground mt-1">
                          {new Date(request.requestedDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
