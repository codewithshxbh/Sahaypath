"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Heart, Loader2, MapPin, Calendar, Weight, User } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { api, handleApiError, showSuccessMessage } from "@/lib/api"

const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]

interface UserProfileSetupProps {
  onComplete: () => void
}

export default function UserProfileSetup({ onComplete }: UserProfileSetupProps) {
  const { user, refreshProfile } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    bloodType: "",
    dateOfBirth: "",
    gender: "",
    weight: "",
    city: "",
    district: "",
    state: "",
    pincode: "",
    medicalConditions: "",
    emergencyContact: "",
    preferredHospitals: "",
    availabilityStatus: "available" as "available" | "unavailable" | "busy"
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.bloodType || !formData.dateOfBirth || !formData.gender || !formData.city || !formData.district || !formData.state || !formData.pincode) {
      handleApiError(new Error("Please fill in all required fields (including city, district, state, and pincode)"))
      return
    }

    setIsLoading(true)
    try {
      // Split user name into first and last name
      const userName = user?.name || "User"
      const nameParts = userName.split(' ')
      const firstName = nameParts[0] || "First"
      const lastName = nameParts.length > 1 ? nameParts.slice(1).join(' ') : "Name"

      const profileData = {
        first_name: firstName,
        last_name: lastName,
        gender: formData.gender,
        blood_type: formData.bloodType,
        date_of_birth: formData.dateOfBirth,
        weight: formData.weight ? parseInt(formData.weight) : undefined,
        city: formData.city,
        district: formData.district,
        state: formData.state,
        pincode: formData.pincode,
        medical_conditions: formData.medicalConditions || undefined,
        availability_status: formData.availabilityStatus,
        total_donations: 0
      }

      await api.updateDonorProfile(profileData)
      showSuccessMessage("Profile setup completed successfully!")
      
      // Refresh the profile data
      await refreshProfile()
      
      // Notify parent component
      onComplete()
    } catch (error) {
      handleApiError(error as Error, "Failed to setup profile")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4" style={{ background: 'linear-gradient(to bottom, #030712, #111827)' }}>
      <Card className="w-full max-w-2xl bg-gray-900 border-gray-800">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Heart className="h-12 w-12 text-green-400" />
          </div>
          <CardTitle className="text-2xl text-white">Complete Your Profile</CardTitle>
          <CardDescription className="text-gray-400">
            Complete your profile to access donation and request services on SahayPath
          </CardDescription>
        </CardHeader>
        <CardContent className="
          [&_label]:text-gray-200 
          [&_input]:!bg-gray-800 [&_input]:!border-gray-700 [&_input]:!text-white [&_input]:placeholder:text-gray-400
          [&_textarea]:!bg-gray-800 [&_textarea]:!border-gray-700 [&_textarea]:!text-white [&_textarea]:placeholder:text-gray-400
          [&_button[data-radix-collection-item]]:!bg-gray-800 [&_button[data-radix-collection-item]]:!text-white [&_button[data-radix-collection-item]]:!border-gray-700
          [&_*[role='combobox']]:!bg-gray-800 [&_*[role='combobox']]:!border-gray-700 [&_*[role='combobox']]:!text-white
          [&_*[data-radix-select-content]]:!bg-gray-800 [&_*[data-radix-select-content]]:!border-gray-700
          [&_*[data-radix-select-item]]:!text-white [&_*[data-radix-select-item]]:hover:!bg-gray-700
        ">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bloodType" className="flex items-center gap-2 text-gray-200">
                  <Heart className="h-4 w-4 text-red-400" />
                  Blood Type *
                </Label>
                <Select
                  value={formData.bloodType}
                  onValueChange={(value) => setFormData({ ...formData, bloodType: value })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                    <SelectValue placeholder="Select your blood type" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    {bloodTypes.map((type) => (
                      <SelectItem key={type} value={type} className="text-white hover:bg-gray-700">
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="dateOfBirth" className="flex items-center gap-2 text-gray-200">
                  <Calendar className="h-4 w-4 text-blue-400" />
                  Date of Birth *
                </Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid md:grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="gender" className="flex items-center gap-2 text-gray-200">
                  <User className="h-4 w-4 text-indigo-400" />
                  Gender *
                </Label>
                <Select
                  value={formData.gender}
                  onValueChange={(value) => setFormData({ ...formData, gender: value })}
                >
                  <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                    <SelectValue placeholder="Select your gender" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-700">
                    <SelectItem value="male" className="text-white hover:bg-gray-700">Male</SelectItem>
                    <SelectItem value="female" className="text-white hover:bg-gray-700">Female</SelectItem>
                    <SelectItem value="other" className="text-white hover:bg-gray-700">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="weight" className="flex items-center gap-2 text-gray-200">
                <Weight className="h-4 w-4 text-green-400" />
                Weight (kg)
              </Label>
              <Input
                id="weight"
                type="number"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                placeholder="e.g., 70"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city" className="flex items-center gap-2 text-gray-200">
                  <MapPin className="h-4 w-4 text-purple-400" />
                  City *
                </Label>
                <Input
                  id="city"
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="e.g., Mumbai"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="district" className="flex items-center gap-2 text-gray-200">
                  <MapPin className="h-4 w-4 text-purple-400" />
                  District *
                </Label>
                <Input
                  id="district"
                  type="text"
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  placeholder="e.g., Mumbai"
                  required
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="state" className="flex items-center gap-2 text-gray-200">
                  <MapPin className="h-4 w-4 text-purple-400" />
                  State *
                </Label>
                <Input
                  id="state"
                  type="text"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  placeholder="e.g., Maharashtra"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pincode" className="flex items-center gap-2 text-gray-200">
                  <MapPin className="h-4 w-4 text-purple-400" />
                  Pincode *
                </Label>
                <Input
                  id="pincode"
                  type="text"
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                  placeholder="e.g., 400001"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="emergencyContact" className="flex items-center gap-2 text-gray-200">
                <User className="h-4 w-4 text-orange-400" />
                Emergency Contact
              </Label>
              <Input
                id="emergencyContact"
                type="tel"
                value={formData.emergencyContact}
                onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                placeholder="Emergency contact number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="preferredHospitals" className="text-gray-200">Preferred Hospitals</Label>
              <Input
                id="preferredHospitals"
                type="text"
                value={formData.preferredHospitals}
                onChange={(e) => setFormData({ ...formData, preferredHospitals: e.target.value })}
                placeholder="e.g., Apollo Hospital, Fortis Hospital (comma separated)"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="medicalConditions" className="text-gray-200">Medical Conditions (if any)</Label>
              <Textarea
                id="medicalConditions"
                value={formData.medicalConditions}
                onChange={(e) => setFormData({ ...formData, medicalConditions: e.target.value })}
                placeholder="Please mention any medical conditions, allergies, or medications"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="availabilityStatus" className="text-gray-200">Availability Status</Label>
              <Select
                value={formData.availabilityStatus}
                onValueChange={(value) => 
                  setFormData({ ...formData, availabilityStatus: value as "available" | "unavailable" | "busy" })
                }
              >
                <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  <SelectItem value="available" className="text-white hover:bg-gray-700">Available for donation</SelectItem>
                  <SelectItem value="busy" className="text-white hover:bg-gray-700">Temporarily unavailable</SelectItem>
                  <SelectItem value="unavailable" className="text-white hover:bg-gray-700">Not available</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" className="w-full bg-green-600 hover:bg-green-700 text-white" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting up profile...
                </>
              ) : (
                "Complete Profile Setup"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}