"use client"

import { useState, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Heart, MapPin, Clock, User, Phone, Calendar, Loader2 } from "lucide-react"
import { useAuth, withAuth } from "@/lib/auth-context"
import { api, DonationRequest, DonorProfile, handleApiError } from "@/lib/api"
import DonorProfileSetup from "@/components/donor-profile-setup"

function Dashboard() {
  const { user, profile } = useAuth()
  const [requests, setRequests] = useState<DonationRequest[]>([])
  const [matchedDonors, setMatchedDonors] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showProfileSetup, setShowProfileSetup] = useState(false)

  const donorProfile = profile as DonorProfile
  const isDonor = user?.role === 'donor'

  // Check if profile setup is needed
  const needsProfileSetup = isDonor && (!donorProfile || !donorProfile.blood_type || !donorProfile.city)

  useEffect(() => {
    if (needsProfileSetup) {
      setShowProfileSetup(true)
      setIsLoading(false)
    } else {
      loadDashboardData()
    }
  }, [user?.role, donorProfile?.blood_type, needsProfileSetup])

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      
      // Only load data if we have proper profile information
      if (isDonor && donorProfile?.blood_type) {
        // Load nearby requests for donors
        const nearbyRequests = await api.getNearbyRequests(donorProfile.blood_type)
        setRequests(nearbyRequests)
      } else if (!isDonor && donorProfile?.blood_type) {
        // Load matched donors for recipients
        const availableDonors = await api.getAvailableDonors(donorProfile.blood_type)
        setMatchedDonors(availableDonors)
      }
      // If no profile data, just leave arrays empty - no error
    } catch (error) {
      // Don't show error toast for missing endpoints, just log
      console.warn("Dashboard data loading failed:", error)
    } finally {
      setIsLoading(false)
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

  // Show profile setup if needed
  if (showProfileSetup) {
    return <DonorProfileSetup onComplete={() => setShowProfileSetup(false)} />
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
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
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Hello, {user?.name}!</h1>
          <p className="text-xl text-gray-600 leading-relaxed">
            {isDonor
              ? "Ready to save lives today? Here are some requests that match your profile."
              : "We've found some potential donors who can help you. Contact them through hospitals."}
          </p>
        </div>

        <Card className="mb-8 border-0 shadow-sm bg-white">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl font-bold text-gray-900">
              <User className="h-6 w-6 text-blue-600" />
              Your Profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                      {user?.role === "donor" ? "Donor" : "Recipient"}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Conditional Content Based on User Type */}
        {isDonor ? (
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Recommended Requests</h2>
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
                {requests.map((request) => (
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
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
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
                        <Button 
                          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg"
                          onClick={() => window.open(`tel:+911234567890`, '_self')}
                        >
                          <Phone className="h-4 w-4 mr-2" />
                          Contact Hospital
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Matched Donors</h2>
            {matchedDonors.length === 0 ? (
              <Card className="text-center p-8">
                <CardContent>
                  <User className="h-12 w-12 mx-auto mb-4 text-gray-400 dark:text-gray-500" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Donors Available</h3>
                  <p className="text-gray-600 dark:text-gray-300">There are no available donors matching your blood type at the moment.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {matchedDonors.map((donor) => (
                  <Card key={donor.id} className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-xl font-bold text-gray-900">Anonymous Donor</CardTitle>
                          <CardDescription className="flex items-center gap-6 mt-3 text-gray-600">
                            <span className="flex items-center gap-2">
                              <Heart className="h-4 w-4" />
                              {donor.blood_type}
                            </span>
                            <span className="flex items-center gap-2">
                              <MapPin className="h-4 w-4" />
                              {donor.location || "Location not specified"}
                            </span>
                            <span className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              Last donation: {donor.last_donation_date ? new Date(donor.last_donation_date).toLocaleDateString() : "Never"}
                            </span>
                          </CardDescription>
                        </div>
                        <Badge className={`${
                          donor.availability_status === 'available' 
                            ? 'bg-green-100 text-green-800 border-green-200' 
                            : 'bg-gray-100 text-gray-800 border-gray-200'
                        }`}>
                          {donor.availability_status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <p className="text-gray-600">
                            <strong className="text-gray-900">Total Donations:</strong> {donor.total_donations}
                          </p>
                          <p className="text-gray-600">
                            <strong className="text-gray-900">Status:</strong> {donor.availability_status}
                          </p>
                        </div>
                        <Button 
                          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-lg"
                          onClick={() => window.open(`tel:+911234567890`, '_self')}
                        >
                          <Phone className="h-4 w-4 mr-2" />
                          Contact via Hospital
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

export default withAuth(Dashboard, ['donor', 'recipient'])
