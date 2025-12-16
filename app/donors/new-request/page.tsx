"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Heart, MapPin, Clock } from "lucide-react"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { api, getNearbyHospitals } from "@/lib/api"

export default function NewRequestPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [userProfile, setUserProfile] = useState<any>(null)
  const [nearbyHospitals, setNearbyHospitals] = useState<any[]>([])
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>('')
  const [isFetchingHospitals, setIsFetchingHospitals] = useState(false)
  const [formData, setFormData] = useState({
    bloodType: '',
    description: '',
    urgencyLevel: 'medium',
    contactPhone: '',
    patientAge: '',
    unitsNeeded: '1'
  })

  // Fetch user profile and nearby hospitals on mount
  useEffect(() => {
    const fetchUserDataAndHospitals = async () => {
      if (!user) return
      
      try {
        // Fetch user's donor profile to get location
        const profile = await api.getDonorProfile()
        setUserProfile(profile)
        
        // If profile has location, fetch nearby hospitals
        if (profile?.city && profile?.district && profile?.state) {
          setIsFetchingHospitals(true)
          const hospitals = await getNearbyHospitals(
            profile.city,
            profile.district,
            profile.state
          ) as any[]
          setNearbyHospitals(hospitals)
          if (hospitals.length > 0) {
            setSelectedHospitalId(hospitals[0].id)
          }
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error)
      } finally {
        setIsFetchingHospitals(false)
      }
    }
    
    fetchUserDataAndHospitals()
  }, [user])

  // Fetch hospitals when blood type changes
  useEffect(() => {
    const fetchHospitals = async () => {
      if (!userProfile?.city || !userProfile?.district || !userProfile?.state || !formData.bloodType) return
      
      setIsFetchingHospitals(true)
      try {
        const hospitals = await getNearbyHospitals(
          userProfile.city,
          userProfile.district,
          userProfile.state,
          formData.bloodType
        ) as any[]
        setNearbyHospitals(hospitals)
        if (hospitals.length > 0 && !selectedHospitalId) {
          setSelectedHospitalId(hospitals[0].id)
        }
      } catch (error) {
        console.error('Failed to fetch hospitals:', error)
      } finally {
        setIsFetchingHospitals(false)
      }
    }
    
    const timeoutId = setTimeout(fetchHospitals, 300)
    return () => clearTimeout(timeoutId)
  }, [formData.bloodType, userProfile])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      toast.error("Please sign in to submit a request")
      router.push("/auth/signin")
      return
    }

    if (!selectedHospitalId) {
      toast.error('Please select a hospital')
      return
    }

    setIsSubmitting(true)
    try {
      // Submit to backend API - goes to selected hospital for approval
      const response = await fetch('/api/requests/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          hospitalId: selectedHospitalId,
          bloodType: formData.bloodType,
          unitsNeeded: parseInt(formData.unitsNeeded),
          urgencyLevel: formData.urgencyLevel,
          medicalReason: formData.description,
          contactPhone: formData.contactPhone,
          patientAge: parseInt(formData.patientAge),
          status: 'pending_approval' // Requires hospital approval
        })
      })

      if (response.ok) {
        toast.success("Request submitted! Awaiting hospital approval.")
        router.push("/donors")
      } else {
        throw new Error("Failed to submit request")
      }
    } catch (error) {
      toast.error("Failed to submit request. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="container mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <Link href="/donors" className="inline-flex items-center text-blue-600 hover:text-blue-800 mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Requests
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">Submit New Donation Request</h1>
          <p className="text-gray-600">Your request will be reviewed by the hospital before being listed publicly</p>
        </div>

        {/* Form */}
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-red-600" />
                Request Details
              </CardTitle>
              <CardDescription>
                Please provide accurate information for your blood donation request
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Blood Type */}
                <div className="space-y-2">
                  <Label htmlFor="bloodType">Blood Type Needed *</Label>
                  <Select value={formData.bloodType} onValueChange={(value) => handleChange('bloodType', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select blood type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A+">A+</SelectItem>
                      <SelectItem value="A-">A-</SelectItem>
                      <SelectItem value="B+">B+</SelectItem>
                      <SelectItem value="B-">B-</SelectItem>
                      <SelectItem value="AB+">AB+</SelectItem>
                      <SelectItem value="AB-">AB-</SelectItem>
                      <SelectItem value="O+">O+</SelectItem>
                      <SelectItem value="O-">O-</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Hospital Selection */}
                <div className="space-y-2">
                  <Label htmlFor="hospital">Preferred Hospital *</Label>
                  {isFetchingHospitals ? (
                    <div className="flex items-center justify-center p-4 text-sm text-muted-foreground border rounded-md">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                      Finding nearby hospitals based on your location...
                    </div>
                  ) : nearbyHospitals.length > 0 ? (
                    <>
                      <Select value={selectedHospitalId} onValueChange={setSelectedHospitalId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a hospital" />
                        </SelectTrigger>
                        <SelectContent>
                          {nearbyHospitals.map((hospital) => (
                            <SelectItem key={hospital.id} value={hospital.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{hospital.hospital_name || hospital.name}</span>
                                <span className="text-xs text-muted-foreground">
                                  {hospital.city}, {hospital.district} • {hospital.proximity_score === 1 ? 'Same City' : hospital.proximity_score === 2 ? 'Same District' : 'Same State'}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3 inline mr-1" />
                        {nearbyHospitals.length} hospital(s) found near {userProfile?.city}, {userProfile?.district}
                      </p>
                    </>
                  ) : (
                    <div className="p-4 border rounded-md bg-yellow-50 text-sm text-yellow-800">
                      No hospitals found in your area. Please ensure your profile has location information.
                    </div>
                  )}
                </div>

                {/* Patient Age and Units Needed */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="patientAge">Patient Age *</Label>
                    <Input
                      id="patientAge"
                      type="number"
                      value={formData.patientAge}
                      onChange={(e) => handleChange('patientAge', e.target.value)}
                      placeholder="Age"
                      min="1"
                      max="120"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="unitsNeeded">Units Needed *</Label>
                    <Select value={formData.unitsNeeded} onValueChange={(value) => handleChange('unitsNeeded', value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 Unit</SelectItem>
                        <SelectItem value="2">2 Units</SelectItem>
                        <SelectItem value="3">3 Units</SelectItem>
                        <SelectItem value="4">4 Units</SelectItem>
                        <SelectItem value="5">5+ Units</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Urgency Level */}
                <div className="space-y-2">
                  <Label htmlFor="urgencyLevel">Urgency Level *</Label>
                  <Select value={formData.urgencyLevel} onValueChange={(value) => handleChange('urgencyLevel', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low - Can wait 1-2 weeks</SelectItem>
                      <SelectItem value="medium">Medium - Needed within 2-3 days</SelectItem>
                      <SelectItem value="high">High - Needed within 24 hours</SelectItem>
                      <SelectItem value="critical">Critical - Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Contact Phone */}
                <div className="space-y-2">
                  <Label htmlFor="contactPhone">Contact Phone *</Label>
                  <Input
                    id="contactPhone"
                    type="tel"
                    value={formData.contactPhone}
                    onChange={(e) => handleChange('contactPhone', e.target.value)}
                    placeholder="+91 XXXXX XXXXX"
                    required
                  />
                </div>

                {/* Case Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">Case Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleChange('description', e.target.value)}
                    placeholder="Please describe the medical situation and why blood is needed..."
                    rows={4}
                    required
                  />
                </div>

                {/* Important Notice */}
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Clock className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-yellow-800 mb-1">Approval Process</h4>
                      <p className="text-sm text-yellow-700">
                        Your request will be reviewed by hospital staff before being made visible to donors. 
                        This typically takes 2-4 hours during business hours.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="flex gap-4">
                  <Link href="/donors">
                    <Button type="button" variant="outline" className="flex-1">
                      Cancel
                    </Button>
                  </Link>
                  <Button 
                    type="submit" 
                    disabled={isSubmitting || !formData.bloodType || !selectedHospitalId || !formData.description}
                    className="flex-1 bg-green-600 hover:bg-green-700"
                  >
                    {isSubmitting ? "Submitting..." : "Submit Request"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}