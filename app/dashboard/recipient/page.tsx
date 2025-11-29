"use client"

import { useState } from "react"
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
import {
  Heart,
  Plus,
  Clock,
  MapPin,
  Phone,
  User,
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

// Mock data for demonstration
const mockRequests = [
  {
    id: "REQ001",
    type: "Blood Donation",
    bloodType: "O-",
    urgency: "critical",
    status: "active",
    location: "AIIMS, New Delhi",
    requestedDate: "2024-01-15",
    requiredBy: "2024-01-15",
    matches: 12,
    description: "Emergency surgery required for accident victim",
  },
  {
    id: "REQ002",
    type: "Platelet Donation",
    bloodType: "B+",
    urgency: "urgent",
    status: "matched",
    location: "Apollo Hospital, Mumbai",
    requestedDate: "2024-01-14",
    requiredBy: "2024-01-16",
    matches: 5,
    description: "Cancer patient undergoing chemotherapy",
  },
  {
    id: "REQ003",
    type: "Blood Donation",
    bloodType: "A+",
    urgency: "moderate",
    status: "completed",
    location: "Fortis Hospital, Bangalore",
    requestedDate: "2024-01-10",
    requiredBy: "2024-01-13",
    matches: 8,
    description: "Scheduled surgery preparation",
  },
]

const mockMatches = [
  {
    id: "DON001",
    name: "Rajesh Kumar",
    bloodType: "O-",
    distance: "2.5 km",
    lastDonation: "2023-10-15",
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
    lastDonation: "2023-11-20",
    rating: 4.8,
    donations: 8,
    available: true,
    phone: "+91 87654 32109",
  },
]

export default function RecipientDashboard() {
  const [activeTab, setActiveTab] = useState("overview")
  const [isNewRequestOpen, setIsNewRequestOpen] = useState(false)
  const [newRequest, setNewRequest] = useState({
    type: "",
    bloodType: "",
    urgency: "",
    location: "",
    requiredBy: "",
    description: "",
    patientName: "",
    patientAge: "",
    contactPerson: "",
    contactPhone: "",
  })

  const handleNewRequestSubmit = () => {
    console.log("New request:", newRequest)
    setIsNewRequestOpen(false)
    // Reset form
    setNewRequest({
      type: "",
      bloodType: "",
      urgency: "",
      location: "",
      requiredBy: "",
      description: "",
      patientName: "",
      patientAge: "",
      contactPerson: "",
      contactPhone: "",
    })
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

                  <div className="space-y-2">
                    <Label htmlFor="location">Hospital/Location *</Label>
                    <Input
                      id="location"
                      value={newRequest.location}
                      onChange={(e) => setNewRequest((prev) => ({ ...prev, location: e.target.value }))}
                      placeholder="Enter hospital name and address"
                    />
                  </div>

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
                    <Button variant="outline" onClick={() => setIsNewRequestOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleNewRequestSubmit} className="bg-accent hover:bg-accent/90">
                      Submit Request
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
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">My Requests</TabsTrigger>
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
              {mockRequests
                .filter((req) => req.status === "active" || req.status === "matched")
                .map((request) => (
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
                ))}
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
              {mockMatches.map((donor) => (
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
                        <span>{new Date(donor.lastDonation).toLocaleDateString()}</span>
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
              ))}
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-6">
            <h2 className="text-2xl font-semibold">Request History</h2>

            <div className="grid gap-4">
              {mockRequests.map((request) => (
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
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
