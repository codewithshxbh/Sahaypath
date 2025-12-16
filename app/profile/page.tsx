"use client"

import React, { useState, useEffect } from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { 
  User, Heart, Hospital, MapPin, Phone, Calendar, Weight, 
  Save, Loader2, Bell, Shield, Eye, EyeOff, CheckCircle, 
  Camera, Edit3, AlertCircle
} from "lucide-react"
import { Navbar } from "@/components/navbar"
import { useAuth, withAuth } from "@/lib/auth-context"
import { api, DonorProfile, HospitalProfile, handleApiError, showSuccessMessage } from "@/lib/api"

const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]
const genders = ["male", "female", "other"]
const availabilityStatus = ["available", "unavailable", "busy"]

// Helper function to convert date to yyyy-MM-dd format for HTML date inputs
const formatDateForInput = (dateValue: string | null | undefined): string => {
  if (!dateValue) return '';
  
  try {
    // Handle both ISO datetime strings and date strings
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return '';
    
    // Format as yyyy-MM-dd
    return date.toISOString().split('T')[0];
  } catch (error) {
    console.error('Date formatting error:', error);
    return '';
  }
};

// Helper function to format date for API - return just YYYY-MM-DD for DATE columns
const formatDateForApi = (dateValue: string): string => {
  if (!dateValue || dateValue.trim() === '') return '';
  
  try {
    // If it's in yyyy-MM-dd format, validate it's a real date
    if (dateValue.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const date = new Date(dateValue);
      if (isNaN(date.getTime()) || date.getFullYear() < 1900) return '';
      return dateValue;
    }
    // If it's an ISO string, extract just the date part
    const date = new Date(dateValue);
    if (isNaN(date.getTime()) || date.getFullYear() < 1900) return '';
    return date.toISOString().split('T')[0]; // Return just YYYY-MM-DD
  } catch (error) {
    console.error('Date API formatting error:', error);
    return '';
  }
};

function ProfileSettings() {
  const { user, profile, refreshProfile } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [unsavedChanges, setUnsavedChanges] = useState(false)

  // Form data based on user type
  const [formData, setFormData] = useState<any>({
    // Basic info
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    bloodType: '',
    weight: '',
    phone: '',
    
    // Location
    address: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    
    // Preferences
    maxTravelDistance: '10',
    preferredTime: 'anytime',
    availabilityStatus: 'available',
    
    // Medical
    medicalConditions: '',
    currentMedications: '',
    lastDonationDate: '',
    
    // Hospital specific
    hospitalName: '',
    registrationNumber: '',
    licenseNumber: '',
    contactPerson: '',
    contactPhone: '',
    departments: '',
    bedCapacity: '',
    bloodBankLicense: '',
    
    // Privacy
    isPublicProfile: true,
    emergencyContact: '',
  })
  const [originalData, setOriginalData] = useState<any>({})

  const isDonor = user?.role === 'user'
  const isHospital = user?.role === 'hospital'

  useEffect(() => {
    loadProfileData()
  }, [profile])

  useEffect(() => {
    // Auto-save functionality
    const autoSaveInterval = setInterval(() => {
      if (unsavedChanges && !isSaving) {
        handleSave()
      }
    }, 30000) // Auto-save every 30 seconds

    return () => clearInterval(autoSaveInterval)
  }, [unsavedChanges, isSaving])

  const loadProfileData = () => {
    if (isDonor && profile) {
      const donorProfile = profile as DonorProfile
      const data = {
        // Basic info
        firstName: donorProfile.first_name || '',
        lastName: donorProfile.last_name || '',
        dateOfBirth: formatDateForInput(donorProfile.date_of_birth),
        gender: donorProfile.gender || '',
        bloodType: donorProfile.blood_type || '',
        weight: donorProfile.weight || '',
        phone: donorProfile.emergency_contact || user?.phone || '',
        
        // Location
        address: donorProfile.address || '',
        city: donorProfile.city || '',
        district: donorProfile.district || '',
        state: donorProfile.state || '',
        pincode: donorProfile.pincode || '',
        
        // Preferences
        maxTravelDistance: donorProfile.max_travel_distance || 10,
        preferredTime: donorProfile.preferred_time || '',
        availabilityStatus: donorProfile.availability_status || 'available',
        
        // Medical
        medicalConditions: donorProfile.medical_conditions || '',
        currentMedications: donorProfile.current_medications || '',
        lastDonationDate: formatDateForInput(donorProfile.last_donation_date),
        
        // Privacy
        isPublicProfile: true, // Default value since property doesn't exist in type
        emergencyContact: user?.phone || '',
      }
      setFormData(data)
      setOriginalData(data)
    } else if (isHospital && profile) {
      const hospitalProfile = profile as HospitalProfile
      const data = {
        hospitalName: hospitalProfile.hospital_name || '',
        registrationNumber: hospitalProfile.registration_number || '',
        licenseNumber: hospitalProfile.license_number || '',
        address: hospitalProfile.address || '',
        city: hospitalProfile.city || '',
        district: hospitalProfile.district || '',
        state: hospitalProfile.state || '',
        pincode: hospitalProfile.pincode || '',
        contactPerson: hospitalProfile.contact_person || '',
        contactPhone: hospitalProfile.contact_phone || '',
        emergencyContact: hospitalProfile.emergency_contact || '',
        departments: Array.isArray(hospitalProfile.departments) 
          ? hospitalProfile.departments.join(', ') 
          : hospitalProfile.departments || '',
        bedCapacity: hospitalProfile.bed_capacity || '',
        bloodBankLicense: hospitalProfile.blood_bank_license || '',
      }
      setFormData(data)
      setOriginalData(data)
    }
  }

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev: any) => {
      const newData = { ...prev, [field]: value }
      setUnsavedChanges(JSON.stringify(newData) !== JSON.stringify(originalData))
      return newData
    })
  }

  const handleSave = async () => {
    try {
      setIsSaving(true)
      
      if (isDonor) {
        const updateData = {
          first_name: formData.firstName,
          last_name: formData.lastName,
          date_of_birth: formatDateForApi(formData.dateOfBirth),
          gender: formData.gender,
          blood_type: formData.bloodType,
          weight: formData.weight ? parseInt(formData.weight) : undefined,
          address: formData.address || '',
          city: formData.city || '',
          district: formData.district || '',
          state: formData.state || '',
          pincode: formData.pincode || '',
          max_travel_distance: formData.maxTravelDistance ? parseInt(formData.maxTravelDistance) : 10,
          preferred_time: formData.preferredTime || null,
          availability_status: formData.availabilityStatus || 'available',
          medical_conditions: formData.medicalConditions || '',
          current_medications: formData.currentMedications || '',
          last_donation_date: formData.lastDonationDate ? formatDateForApi(formData.lastDonationDate) : null,
          emergency_contact: formData.phone || formData.emergencyContact || '',
        }
        
        await api.updateDonorProfile(updateData)
      } else if (isHospital) {
        const updateData = {
          hospital_name: formData.hospitalName,
          registration_number: formData.registrationNumber,
          license_number: formData.licenseNumber,
          address: formData.address,
          city: formData.city,
          district: formData.district,
          state: formData.state,
          pincode: formData.pincode,
          contact_person: formData.contactPerson,
          contact_phone: formData.contactPhone,
          emergency_contact: formData.emergencyContact,
          departments: formData.departments.split(',').map((d: string) => d.trim()).filter(Boolean),
          bed_capacity: formData.bedCapacity ? parseInt(formData.bedCapacity) : undefined,
          blood_bank_license: formData.bloodBankLicense,
        }
        
        await api.updateHospitalProfile(updateData)
      }

      await refreshProfile()
      setOriginalData(formData)
      setUnsavedChanges(false)
      setLastSaved(new Date())
      showSuccessMessage('Profile updated successfully!')
      
    } catch (error) {
      handleApiError(error as Error, 'Failed to update profile')
    } finally {
      setIsSaving(false)
    }
  }

  const renderDonorForm = () => (
    <div className="space-y-8">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Basic Information
          </CardTitle>
          <CardDescription>Update your personal details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => handleInputChange('firstName', e.target.value)}
                placeholder="Enter your first name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => handleInputChange('lastName', e.target.value)}
                placeholder="Enter your last name"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dateOfBirth">Date of Birth</Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Gender</Label>
              <Select value={formData.gender} onValueChange={(value) => handleInputChange('gender', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  {genders.map((gender) => (
                    <SelectItem key={gender} value={gender}>
                      {gender.charAt(0).toUpperCase() + gender.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="Enter your phone number"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Medical Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            Medical Information
          </CardTitle>
          <CardDescription>Your medical details for donation matching</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bloodType">Blood Type</Label>
              <Select value={formData.bloodType} onValueChange={(value) => handleInputChange('bloodType', value)}>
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
            <div className="space-y-2">
              <Label htmlFor="weight">Weight (kg)</Label>
              <Input
                id="weight"
                type="number"
                value={formData.weight}
                onChange={(e) => handleInputChange('weight', e.target.value)}
                placeholder="Enter your weight"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastDonationDate">Last Donation Date</Label>
              <Input
                id="lastDonationDate"
                type="date"
                value={formData.lastDonationDate}
                onChange={(e) => handleInputChange('lastDonationDate', e.target.value)}
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="medicalConditions">Medical Conditions</Label>
            <Textarea
              id="medicalConditions"
              value={formData.medicalConditions}
              onChange={(e) => handleInputChange('medicalConditions', e.target.value)}
              placeholder="List any medical conditions (optional)"
              rows={3}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="currentMedications">Current Medications</Label>
            <Textarea
              id="currentMedications"
              value={formData.currentMedications}
              onChange={(e) => handleInputChange('currentMedications', e.target.value)}
              placeholder="List current medications (optional)"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Location & Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Location & Preferences
          </CardTitle>
          <CardDescription>Set your location and donation preferences</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) => handleInputChange('address', e.target.value)}
              placeholder="Enter your full address"
              rows={2}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => handleInputChange('city', e.target.value)}
                placeholder="Enter your city"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="district">District</Label>
              <Input
                id="district"
                value={formData.district}
                onChange={(e) => handleInputChange('district', e.target.value)}
                placeholder="Enter your district"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                value={formData.state}
                onChange={(e) => handleInputChange('state', e.target.value)}
                placeholder="Enter your state"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pincode">Pincode</Label>
              <Input
                id="pincode"
                value={formData.pincode}
                onChange={(e) => handleInputChange('pincode', e.target.value)}
                placeholder="Enter pincode"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="maxTravelDistance">Max Travel Distance (km)</Label>
              <Input
                id="maxTravelDistance"
                type="number"
                value={formData.maxTravelDistance}
                onChange={(e) => handleInputChange('maxTravelDistance', e.target.value)}
                placeholder="How far can you travel?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="availabilityStatus">Availability Status</Label>
              <Select value={formData.availabilityStatus} onValueChange={(value) => handleInputChange('availabilityStatus', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availabilityStatus.map((status) => (
                    <SelectItem key={status} value={status}>
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                          status === 'available' ? 'bg-green-500' : 
                          status === 'busy' ? 'bg-yellow-500' : 'bg-red-500'
                        }`} />
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="preferredTime">Preferred Time</Label>
            <Select
              value={formData.preferredTime}
              onValueChange={(value) => handleInputChange('preferredTime', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select preferred time" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="anytime">Anytime</SelectItem>
                <SelectItem value="morning">Morning (6 AM - 12 PM)</SelectItem>
                <SelectItem value="afternoon">Afternoon (12 PM - 6 PM)</SelectItem>
                <SelectItem value="evening">Evening (6 PM - 10 PM)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Emergency Contact */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Emergency Contact
          </CardTitle>
          <CardDescription>Contact information for emergencies</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="emergencyContact">Emergency Contact Number</Label>
            <Input
              id="emergencyContact"
              type="tel"
              value={formData.emergencyContact}
              onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
              placeholder="Emergency contact number"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )

  const renderHospitalForm = () => (
    <div className="space-y-8">
      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Hospital className="h-5 w-5" />
            Hospital Information
          </CardTitle>
          <CardDescription>Update your hospital details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="hospitalName">Hospital Name</Label>
              <Input
                id="hospitalName"
                value={formData.hospitalName}
                onChange={(e) => handleInputChange('hospitalName', e.target.value)}
                placeholder="Enter hospital name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="registrationNumber">Registration Number</Label>
              <Input
                id="registrationNumber"
                value={formData.registrationNumber}
                onChange={(e) => handleInputChange('registrationNumber', e.target.value)}
                placeholder="Hospital registration number"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="licenseNumber">License Number</Label>
              <Input
                id="licenseNumber"
                value={formData.licenseNumber}
                onChange={(e) => handleInputChange('licenseNumber', e.target.value)}
                placeholder="Medical license number"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bloodBankLicense">Blood Bank License</Label>
              <Input
                id="bloodBankLicense"
                value={formData.bloodBankLicense}
                onChange={(e) => handleInputChange('bloodBankLicense', e.target.value)}
                placeholder="Blood bank license (if applicable)"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="address">Hospital Address</Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) => handleInputChange('address', e.target.value)}
              placeholder="Enter complete hospital address"
              rows={3}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => handleInputChange('city', e.target.value)}
                placeholder="Enter city"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="district">District</Label>
              <Input
                id="district"
                value={formData.district}
                onChange={(e) => handleInputChange('district', e.target.value)}
                placeholder="Enter district"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                value={formData.state}
                onChange={(e) => handleInputChange('state', e.target.value)}
                placeholder="Enter state"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pincode">Pincode</Label>
              <Input
                id="pincode"
                value={formData.pincode}
                onChange={(e) => handleInputChange('pincode', e.target.value)}
                placeholder="Enter pincode"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Contact Information
          </CardTitle>
          <CardDescription>Contact details for hospital staff</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="contactPerson">Contact Person</Label>
              <Input
                id="contactPerson"
                value={formData.contactPerson}
                onChange={(e) => handleInputChange('contactPerson', e.target.value)}
                placeholder="Primary contact person name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactPhone">Contact Phone</Label>
              <Input
                id="contactPhone"
                type="tel"
                value={formData.contactPhone}
                onChange={(e) => handleInputChange('contactPhone', e.target.value)}
                placeholder="Primary contact number"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="emergencyContact">Emergency Contact</Label>
            <Input
              id="emergencyContact"
              type="tel"
              value={formData.emergencyContact}
              onChange={(e) => handleInputChange('emergencyContact', e.target.value)}
              placeholder="24/7 emergency contact number"
            />
          </div>
        </CardContent>
      </Card>

      {/* Hospital Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Hospital className="h-5 w-5" />
            Hospital Details
          </CardTitle>
          <CardDescription>Departments and capacity information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bedCapacity">Bed Capacity</Label>
              <Input
                id="bedCapacity"
                type="number"
                value={formData.bedCapacity}
                onChange={(e) => handleInputChange('bedCapacity', e.target.value)}
                placeholder="Total bed capacity"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="departments">Departments</Label>
            <Textarea
              id="departments"
              value={formData.departments}
              onChange={(e) => handleInputChange('departments', e.target.value)}
              placeholder="List hospital departments (comma separated)"
              rows={3}
            />
            <p className="text-sm text-muted-foreground">
              Example: Cardiology, Neurology, Emergency, ICU, Blood Bank
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading profile...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Profile Settings</h1>
            <p className="text-muted-foreground">
              Manage your profile information and preferences
            </p>
          </div>
          
          <div className="flex items-center gap-4 mt-4 md:mt-0">
            {lastSaved && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle className="h-4 w-4 text-green-500" />
                Last saved: {lastSaved.toLocaleTimeString()}
              </div>
            )}
            
            {unsavedChanges && (
              <Badge variant="outline" className="text-orange-600 border-orange-200">
                <AlertCircle className="h-3 w-3 mr-1" />
                Unsaved changes
              </Badge>
            )}
            
            <Button 
              onClick={handleSave}
              disabled={isSaving || !unsavedChanges}
              className="min-w-[100px]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Profile Form */}
        <div className="max-w-4xl mx-auto">
          {isDonor ? renderDonorForm() : isHospital ? renderHospitalForm() : (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">Profile type not supported</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

export default withAuth(ProfileSettings, ['user', 'hospital'])