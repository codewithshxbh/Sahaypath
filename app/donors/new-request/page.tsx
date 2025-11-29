"use client"

import { useState } from "react"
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

export default function NewRequestPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    bloodType: '',
    preferredHospital: '',
    description: '',
    urgencyLevel: 'medium',
    contactPhone: '',
    patientAge: '',
    unitsNeeded: '1'
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      toast.error("Please sign in to submit a request")
      router.push("/auth/signin")
      return
    }

    setIsSubmitting(true)
    try {
      // TODO: Submit to backend API for hospital approval
      const response = await fetch('/api/donation-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          ...formData,
          patientAge: parseInt(formData.patientAge),
          unitsNeeded: parseInt(formData.unitsNeeded),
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

                {/* Preferred Hospital */}
                <div className="space-y-2">
                  <Label htmlFor="preferredHospital">Preferred Hospital *</Label>
                  <Input
                    id="preferredHospital"
                    value={formData.preferredHospital}
                    onChange={(e) => handleChange('preferredHospital', e.target.value)}
                    placeholder="Enter hospital name"
                    required
                  />
                </div>

                {/* Patient Details */}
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

                {/* Description */}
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
                    disabled={isSubmitting || !formData.bloodType || !formData.preferredHospital || !formData.description}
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