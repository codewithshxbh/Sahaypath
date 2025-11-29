"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { MapPin, Calendar, Heart, Phone, Clock } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { api } from "@/lib/api"

  const { user } = useAuth()
  const router = useRouter()
  const [isListing, setIsListing] = useState(false)
  const [donors, setDonors] = useState<any[]>([])
  const [loadingDonors, setLoadingDonors] = useState(true)

  // Fetch donors from API
  const fetchDonors = async () => {
    setLoadingDonors(true)
    try {
      // Use default location if not available
      const latitude = user?.profile?.latitude || 28.6139 // Delhi default
      const longitude = user?.profile?.longitude || 77.2090
      const bloodType = user?.profile?.blood_type || "O+"
      const radius = 25
      const response = await api.request<any>(`/donors/nearby?bloodType=${bloodType}&latitude=${latitude}&longitude=${longitude}&radius=${radius}`)
      setDonors(response.data.donors || [])
    } catch (error) {
      toast.error("Could not load donors")
    } finally {
      setLoadingDonors(false)
    }
  }

  useEffect(() => {
    fetchDonors()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleListYourself = async () => {
    if (!user) {
      toast.error("Please sign in to list yourself")
      router.push("/auth/signin")
      return
    }

    setIsListing(true)
    try {
      const response = await api.autoListProfile()
      toast.success(response.message)
      await fetchDonors() // Refresh donor list immediately
    } catch (error: any) {
      toast.error(error.message || "Failed to list yourself. Please complete your profile first.")
      if (error.message?.includes('complete your profile')) {
        router.push("/profile")
      }
    } finally {
      setIsListing(false)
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
              <p className="text-xl text-gray-600">Connect with verified donors who can help you in your time of need</p>
            </div>
            <Button 
              size="lg" 
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={handleListYourself}
              disabled={isListing}
            >
              <Heart className="h-5 w-5 mr-2" />
              {isListing ? "Listing..." : "List Yourself"}
            </Button>
          </div>
          {/* Tabs */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="border-b">
              <div className="flex">
                <button className="px-6 py-4 text-green-600 border-b-2 border-green-600 font-medium bg-green-50">
                  All Donors
                </button>
                <button className="px-6 py-4 text-gray-500 hover:text-gray-700 font-medium">
                  My Requests
                </button>
              </div>
            </div>
            {/* Tab Content */}
            <div className="p-6">
              {loadingDonors ? (
                <div className="text-center py-8 text-gray-500">Loading donors...</div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                  {donors.length === 0 ? (
                    <div className="col-span-3 text-center py-8 text-gray-500">No donors found nearby.</div>
                  ) : (
                    donors.map((donor) => (
                      <Card key={donor.id} className={`border-l-4 shadow-sm hover:shadow-md transition-shadow bg-white h-full border-l-${donor.availability_status === 'available' ? 'green' : donor.availability_status === 'busy' ? 'yellow' : 'gray'}-500`}>
                        <CardContent className="p-6 h-full flex flex-col">
                          <div className="flex justify-between items-start mb-3">
                            <div className="font-semibold text-lg text-gray-900">{donor.first_name} {donor.last_name?.charAt(0)}.</div>
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${donor.availability_status === 'available' ? 'bg-green-100 text-green-700' : donor.availability_status === 'busy' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-200 text-gray-700'}`}>{donor.availability_status.toUpperCase()}</span>
                          </div>
                          <div className="space-y-2 mb-4 flex-1">
                            <div className="flex items-center gap-2 text-gray-600">
                              <Heart className="h-4 w-4" />
                              Blood Type: {donor.blood_type}
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <MapPin className="h-4 w-4" />
                              {donor.city} - {donor.distance_km ? donor.distance_km.toFixed(1) : '?'} km away
                            </div>
                            <div className="flex items-center gap-2 text-gray-600">
                              <Calendar className="h-4 w-4" />
                              Last donation: {donor.last_donation_date ? donor.last_donation_date : 'N/A'}
                            </div>
                            <div className="text-sm text-gray-600">
                              Total donations: {donor.total_donations} | Available {donor.preferred_time || 'anytime'}
                            </div>
                          </div>
                          <Button className={`w-full font-semibold py-3 rounded-lg mt-auto ${donor.availability_status === 'available' ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-gray-400 text-white cursor-not-allowed'}`} disabled={donor.availability_status !== 'available'}>
                            <Phone className="mr-2 h-4 w-4" />
                            {donor.availability_status === 'available' ? 'Contact Donor' : 'Currently Busy'}
                          </Button>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}