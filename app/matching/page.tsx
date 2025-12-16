"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { 
  Heart, 
  MapPin, 
  Clock, 
  Users, 
  AlertTriangle, 
  Loader2,
  Search,
  Filter,
  SortAsc,
  Phone,
  Mail,
  Plus
} from "lucide-react"
import { useAuth, withAuth } from "@/lib/auth-context"
import { api, DonationRequest, DonorProfile, handleApiError } from "@/lib/api"
import Link from "next/link"

const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]

function MatchingPage() {
  const { user, profile } = useAuth()
  const [isLoading, setIsLoading] = useState(true)
  
  // Redirect hospital users to their dashboard
  useEffect(() => {
    if (user?.role === 'hospital') {
      window.location.href = '/dashboard/hospital'
    }
  }, [user])
  
  // Data states
  const [requests, setRequests] = useState<DonationRequest[]>([])
  const [donors, setDonors] = useState<DonorProfile[]>([])
  const [filteredRequests, setFilteredRequests] = useState<DonationRequest[]>([])
  const [filteredDonors, setFilteredDonors] = useState<DonorProfile[]>([])
  
  // Stats
  const [stats, setStats] = useState({
    activeMatches: 247,
    successRate: 94,
    avgResponseTime: "2.3h",
    criticalCases: 12
  })
  
  // Filter states
  const [filters, setFilters] = useState({
    bloodType: "",
    urgency: "",
    location: "",
    radius: "10"
  })
  
  const [searchTerm, setSearchTerm] = useState("")
  
  const donorProfile = profile as DonorProfile
  const isDonor = user?.role === 'user'

  useEffect(() => {
    loadMatchingData()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [requests, donors, filters, searchTerm])

  const loadMatchingData = async () => {
    try {
      setIsLoading(true)
      
      if (isDonor) {
        // Load nearby requests for donors
        const nearbyRequests = await api.getNearbyRequests(donorProfile?.blood_type)
        setRequests(nearbyRequests)
        setStats(prev => ({ ...prev, criticalCases: nearbyRequests.filter(r => r.urgency_level === 'critical').length }))
      } else {
        // Load available donors for recipients
        const availableDonors = await api.getAvailableDonors(donorProfile?.blood_type)
        setDonors(availableDonors)
      }
    } catch (error) {
      handleApiError(error as Error, "Failed to load matching data")
    } finally {
      setIsLoading(false)
    }
  }

  const applyFilters = () => {
    if (isDonor) {
      let filtered = [...requests]
      
      if (filters.bloodType) {
        filtered = filtered.filter(req => req.blood_type === filters.bloodType)
      }
      
      if (filters.urgency) {
        filtered = filtered.filter(req => req.urgency_level === filters.urgency)
      }
      
      if (searchTerm) {
        filtered = filtered.filter(req => 
          req.patient_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          req.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
          req.doctor_name.toLowerCase().includes(searchTerm.toLowerCase())
        )
      }
      
      setFilteredRequests(filtered)
    } else {
      let filtered = [...donors]
      
      if (filters.bloodType) {
        filtered = filtered.filter(donor => donor.blood_type === filters.bloodType)
      }
      
      if (searchTerm) {
        filtered = filtered.filter(donor => 
          donor.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          donor.preferred_hospitals?.toLowerCase().includes(searchTerm.toLowerCase())
        )
      }
      
      setFilteredDonors(filtered)
    }
  }

  const getUrgencyColor = (urgency: string) => {
    switch (urgency.toLowerCase()) {
      case "critical":
        return "bg-red-100 text-red-800 border-red-200"
      case "urgent":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "routine":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const calculateCompatibilityScore = (donorBloodType: string, requestBloodType: string) => {
    const compatibilityMatrix: Record<string, string[]> = {
      "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
      "O+": ["O+", "A+", "B+", "AB+"],
      "A-": ["A-", "A+", "AB-", "AB+"],
      "A+": ["A+", "AB+"],
      "B-": ["B-", "B+", "AB-", "AB+"],
      "B+": ["B+", "AB+"],
      "AB-": ["AB-", "AB+"],
      "AB+": ["AB+"]
    }
    
    const canDonate = compatibilityMatrix[donorBloodType]?.includes(requestBloodType)
    return canDonate ? 100 : 0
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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading intelligent matches...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-4">Smart Matching</h1>
            <p className="text-xl text-muted-foreground">
              {isDonor 
                ? "Discover blood requests that match your profile and help save lives"
                : "Connect with compatible donors through our intelligent matching system"
              }
            </p>
          </div>
          
          {/* Create Request Button - always show for non-hospital users */}
          {user?.role !== 'hospital' && (
          <Link href="/donors/new-request">
            <Button size="lg" className="bg-red-600 hover:bg-red-700 text-white">
              <Plus className="h-5 w-5 mr-2" />
              Create Request
            </Button>
          </Link>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Matches</p>
                  <p className="text-2xl font-bold text-primary">{stats.activeMatches}</p>
                </div>
                <Heart className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Success Rate</p>
                  <p className="text-2xl font-bold text-green-600">{stats.successRate}%</p>
                </div>
                <Users className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Avg. Response Time</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.avgResponseTime}</p>
                </div>
                <Clock className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Critical Cases</p>
                  <p className="text-2xl font-bold text-red-600">{stats.criticalCases}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Intelligent Filters
            </CardTitle>
            <CardDescription>
              Our AI-powered matching system optimizes results based on your preferences
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="search"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Blood Type</Label>
                <Select
                  value={filters.bloodType}
                  onValueChange={(value) => setFilters({ ...filters, bloodType: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="All blood types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All blood types</SelectItem>
                    {bloodTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {isDonor && (
                <div className="space-y-2">
                  <Label>Urgency Level</Label>
                  <Select
                    value={filters.urgency}
                    onValueChange={(value) => setFilters({ ...filters, urgency: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All urgencies" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">All urgencies</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="routine">Routine</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>Distance</Label>
                <Select
                  value={filters.radius}
                  onValueChange={(value) => setFilters({ ...filters, radius: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">Within 5 km</SelectItem>
                    <SelectItem value="10">Within 10 km</SelectItem>
                    <SelectItem value="25">Within 25 km</SelectItem>
                    <SelectItem value="50">Within 50 km</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-6">
          {isDonor ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">
                  Blood Requests ({filteredRequests.length})
                </h2>
                <Button variant="outline" size="sm">
                  <SortAsc className="h-4 w-4 mr-2" />
                  Sort by Urgency
                </Button>
              </div>

              {filteredRequests.length === 0 ? (
                <Card className="text-center p-8">
                  <CardContent>
                    <Heart className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Matching Requests</h3>
                    <p className="text-gray-600">
                      No blood requests match your current filters. Try adjusting your search criteria.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {filteredRequests.map((request) => (
                    <Card key={request.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-4 mb-3">
                              <h3 className="text-lg font-semibold">{request.blood_type} Blood Needed</h3>
                              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                                {request.blood_type}
                              </Badge>
                              {request.units_needed && (
                                <Badge variant="secondary">
                                  {request.units_needed} unit{request.units_needed > 1 ? 's' : ''}
                                </Badge>
                              )}
                              <Badge className={getUrgencyColor(request.urgency_level)}>
                                {request.urgency_level}
                              </Badge>
                            </div>
                            
                            <div className="grid md:grid-cols-3 gap-4 text-sm text-gray-600 mb-4">
                              {request.hospital_name && (
                                <div className="flex items-center gap-2">
                                  <MapPin className="h-4 w-4" />
                                  <span className="font-medium text-blue-600">{request.hospital_name}</span>
                                </div>
                              )}
                              {request.patient_name && (
                                <div className="flex items-center gap-2">
                                  <Users className="h-4 w-4" />
                                  <span>Patient: {request.patient_name}</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                <span>Required: {request.required_by ? new Date(request.required_by).toLocaleDateString() : 'ASAP'}</span>
                              </div>
                            </div>

                            {request.medical_reason && (
                              <div className="text-sm bg-red-50 p-3 rounded-lg mb-3">
                                <p className="text-red-900"><strong>Medical Reason:</strong> {request.medical_reason}</p>
                              </div>
                            )}

                            {request.doctor_name && (
                              <div className="text-sm text-gray-600">
                                <p><strong>Doctor:</strong> {request.doctor_name}</p>
                              </div>
                            )}
                          </div>

                          <div className="text-right ml-4">
                            {donorProfile?.blood_type && (
                              <div className="mb-4">
                                <div className="text-2xl font-bold text-green-600">
                                  {calculateCompatibilityScore(donorProfile.blood_type, request.blood_type)}%
                                </div>
                                <div className="text-xs text-gray-500">Compatibility</div>
                              </div>
                            )}
                            
                            <Button className="bg-blue-600 hover:bg-blue-700">
                              Donate Blood
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">
                  Available Donors ({filteredDonors.length})
                </h2>
              </div>

              {filteredDonors.length === 0 ? (
                <Card className="text-center p-8">
                  <CardContent>
                    <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Available Donors</h3>
                    <p className="text-gray-600">
                      No donors match your current criteria. Try expanding your search area.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredDonors.map((donor) => (
                    <Card key={donor.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="text-center mb-4">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Users className="h-6 w-6 text-blue-600" />
                          </div>
                          <h3 className="text-lg font-semibold">Anonymous Donor</h3>
                          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                            {donor.blood_type}
                          </Badge>
                        </div>

                        <div className="space-y-2 text-sm mb-4">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Location:</span>
                            <span>{donor.location || 'Not specified'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Total Donations:</span>
                            <span>{donor.total_donations}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Status:</span>
                            <Badge variant={donor.availability_status === 'available' ? 'secondary' : 'outline'}>
                              {donor.availability_status}
                            </Badge>
                          </div>
                        </div>

                        <Button className="w-full bg-blue-600 hover:bg-blue-700">
                          <Mail className="h-4 w-4 mr-2" />
                          Request via Hospital
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default withAuth(MatchingPage, ['user'])