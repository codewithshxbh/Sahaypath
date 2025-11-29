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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Building2,
  Plus,
  Users,
  Calendar,
  Target,
  TrendingUp,
  MapPin,
  Phone,
  Mail,
  UserPlus,
  Megaphone,
  BarChart3,
  Award,
} from "lucide-react"
import Link from "next/link"

// Mock data for NGO dashboard
const mockCampaigns = [
  {
    id: "C001",
    name: "Blood Drive - Delhi University",
    type: "Blood Donation",
    status: "active",
    startDate: "2024-01-15",
    endDate: "2024-01-17",
    location: "Delhi University Campus",
    targetDonors: 200,
    registeredDonors: 145,
    completedDonations: 89,
    volunteers: 12,
  },
  {
    id: "C002",
    name: "Emergency Blood Appeal - Mumbai",
    type: "Emergency Drive",
    status: "urgent",
    startDate: "2024-01-16",
    endDate: "2024-01-18",
    location: "Multiple locations in Mumbai",
    targetDonors: 500,
    registeredDonors: 287,
    completedDonations: 156,
    volunteers: 25,
  },
  {
    id: "C003",
    name: "Organ Donation Awareness",
    type: "Awareness Campaign",
    status: "completed",
    startDate: "2024-01-10",
    endDate: "2024-01-12",
    location: "Bangalore Tech Parks",
    targetDonors: 100,
    registeredDonors: 134,
    completedDonations: 78,
    volunteers: 8,
  },
]

const mockVolunteers = [
  {
    id: "V001",
    name: "Rahul Sharma",
    email: "rahul@email.com",
    phone: "+91 98765 43210",
    role: "Campaign Coordinator",
    joinDate: "2023-06-15",
    activeCampaigns: 3,
    totalHours: 156,
    status: "active",
  },
  {
    id: "V002",
    name: "Priya Patel",
    email: "priya@email.com",
    phone: "+91 87654 32109",
    role: "Outreach Specialist",
    joinDate: "2023-08-20",
    activeCampaigns: 2,
    totalHours: 98,
    status: "active",
  },
  {
    id: "V003",
    name: "Amit Kumar",
    email: "amit@email.com",
    phone: "+91 76543 21098",
    role: "Event Manager",
    joinDate: "2023-04-10",
    activeCampaigns: 1,
    totalHours: 234,
    status: "inactive",
  },
]

const mockImpactStats = {
  totalDonors: 2847,
  totalDonations: 1923,
  livesImpacted: 5769,
  activeCampaigns: 8,
  totalVolunteers: 45,
  partneredHospitals: 23,
}

export default function NGODashboard() {
  const [activeTab, setActiveTab] = useState("overview")
  const [isNewCampaignOpen, setIsNewCampaignOpen] = useState(false)
  const [isNewVolunteerOpen, setIsNewVolunteerOpen] = useState(false)
  const [newCampaign, setNewCampaign] = useState({
    name: "",
    type: "",
    description: "",
    startDate: "",
    endDate: "",
    location: "",
    targetDonors: "",
    budget: "",
    coordinator: "",
  })
  const [newVolunteer, setNewVolunteer] = useState({
    name: "",
    email: "",
    phone: "",
    role: "",
    skills: "",
    availability: "",
  })

  const handleNewCampaignSubmit = () => {
    console.log("New campaign:", newCampaign)
    setIsNewCampaignOpen(false)
    setNewCampaign({
      name: "",
      type: "",
      description: "",
      startDate: "",
      endDate: "",
      location: "",
      targetDonors: "",
      budget: "",
      coordinator: "",
    })
  }

  const handleNewVolunteerSubmit = () => {
    console.log("New volunteer:", newVolunteer)
    setIsNewVolunteerOpen(false)
    setNewVolunteer({
      name: "",
      email: "",
      phone: "",
      role: "",
      skills: "",
      availability: "",
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "primary"
      case "urgent":
        return "destructive"
      case "completed":
        return "secondary"
      case "inactive":
        return "muted"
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
              <Building2 className="h-8 w-8 text-primary" />
              <div>
                <span className="text-2xl font-bold text-foreground">सहायPath</span>
                <p className="text-sm text-muted-foreground">LifeCare Foundation</p>
              </div>
            </Link>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm">
                <Megaphone className="h-4 w-4 mr-2" />
                Broadcast Alert
              </Button>
              <Button variant="outline" size="sm">
                Settings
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
              <h1 className="text-3xl font-bold text-balance">NGO Dashboard</h1>
              <p className="text-muted-foreground">
                Manage campaigns, coordinate volunteers, and amplify your community impact.
              </p>
            </div>
            <div className="flex space-x-2">
              <Dialog open={isNewVolunteerOpen} onOpenChange={setIsNewVolunteerOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <UserPlus className="mr-2 h-4 w-4" />
                    Add Volunteer
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Add New Volunteer</DialogTitle>
                    <DialogDescription>Register a new volunteer to join your campaigns.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="volunteerName">Full Name *</Label>
                        <Input
                          id="volunteerName"
                          value={newVolunteer.name}
                          onChange={(e) => setNewVolunteer((prev) => ({ ...prev, name: e.target.value }))}
                          placeholder="Enter volunteer name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="volunteerEmail">Email *</Label>
                        <Input
                          id="volunteerEmail"
                          type="email"
                          value={newVolunteer.email}
                          onChange={(e) => setNewVolunteer((prev) => ({ ...prev, email: e.target.value }))}
                          placeholder="volunteer@email.com"
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="volunteerPhone">Phone Number *</Label>
                        <Input
                          id="volunteerPhone"
                          value={newVolunteer.phone}
                          onChange={(e) => setNewVolunteer((prev) => ({ ...prev, phone: e.target.value }))}
                          placeholder="+91 98765 43210"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="volunteerRole">Role *</Label>
                        <Select
                          value={newVolunteer.role}
                          onValueChange={(value) => setNewVolunteer((prev) => ({ ...prev, role: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="coordinator">Campaign Coordinator</SelectItem>
                            <SelectItem value="outreach">Outreach Specialist</SelectItem>
                            <SelectItem value="event-manager">Event Manager</SelectItem>
                            <SelectItem value="social-media">Social Media Manager</SelectItem>
                            <SelectItem value="logistics">Logistics Coordinator</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="volunteerSkills">Skills & Experience</Label>
                      <Textarea
                        id="volunteerSkills"
                        value={newVolunteer.skills}
                        onChange={(e) => setNewVolunteer((prev) => ({ ...prev, skills: e.target.value }))}
                        placeholder="List relevant skills and experience"
                        rows={3}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="volunteerAvailability">Availability</Label>
                      <Select
                        value={newVolunteer.availability}
                        onValueChange={(value) => setNewVolunteer((prev) => ({ ...prev, availability: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select availability" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="full-time">Full-time (40+ hours/week)</SelectItem>
                          <SelectItem value="part-time">Part-time (20-40 hours/week)</SelectItem>
                          <SelectItem value="weekends">Weekends only</SelectItem>
                          <SelectItem value="flexible">Flexible schedule</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" onClick={() => setIsNewVolunteerOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleNewVolunteerSubmit} className="bg-accent hover:bg-accent/90">
                        Add Volunteer
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={isNewCampaignOpen} onOpenChange={setIsNewCampaignOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-accent hover:bg-accent/90">
                    <Plus className="mr-2 h-4 w-4" />
                    New Campaign
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create New Campaign</DialogTitle>
                    <DialogDescription>Launch a new donation drive or awareness campaign.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="campaignName">Campaign Name *</Label>
                      <Input
                        id="campaignName"
                        value={newCampaign.name}
                        onChange={(e) => setNewCampaign((prev) => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter campaign name"
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="campaignType">Campaign Type *</Label>
                        <Select
                          value={newCampaign.type}
                          onValueChange={(value) => setNewCampaign((prev) => ({ ...prev, type: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="blood-drive">Blood Donation Drive</SelectItem>
                            <SelectItem value="organ-awareness">Organ Donation Awareness</SelectItem>
                            <SelectItem value="emergency-appeal">Emergency Appeal</SelectItem>
                            <SelectItem value="community-outreach">Community Outreach</SelectItem>
                            <SelectItem value="educational">Educational Campaign</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="targetDonors">Target Donors</Label>
                        <Input
                          id="targetDonors"
                          type="number"
                          value={newCampaign.targetDonors}
                          onChange={(e) => setNewCampaign((prev) => ({ ...prev, targetDonors: e.target.value }))}
                          placeholder="Number of donors"
                        />
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="startDate">Start Date *</Label>
                        <Input
                          id="startDate"
                          type="date"
                          value={newCampaign.startDate}
                          onChange={(e) => setNewCampaign((prev) => ({ ...prev, startDate: e.target.value }))}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="endDate">End Date *</Label>
                        <Input
                          id="endDate"
                          type="date"
                          value={newCampaign.endDate}
                          onChange={(e) => setNewCampaign((prev) => ({ ...prev, endDate: e.target.value }))}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="location">Location *</Label>
                      <Input
                        id="location"
                        value={newCampaign.location}
                        onChange={(e) => setNewCampaign((prev) => ({ ...prev, location: e.target.value }))}
                        placeholder="Campaign location or area"
                      />
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="budget">Budget (₹)</Label>
                        <Input
                          id="budget"
                          type="number"
                          value={newCampaign.budget}
                          onChange={(e) => setNewCampaign((prev) => ({ ...prev, budget: e.target.value }))}
                          placeholder="Campaign budget"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="coordinator">Campaign Coordinator</Label>
                        <Select
                          value={newCampaign.coordinator}
                          onValueChange={(value) => setNewCampaign((prev) => ({ ...prev, coordinator: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select coordinator" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="rahul">Rahul Sharma</SelectItem>
                            <SelectItem value="priya">Priya Patel</SelectItem>
                            <SelectItem value="amit">Amit Kumar</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="description">Campaign Description *</Label>
                      <Textarea
                        id="description"
                        value={newCampaign.description}
                        onChange={(e) => setNewCampaign((prev) => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe the campaign objectives and activities"
                        rows={4}
                      />
                    </div>

                    <div className="flex justify-end space-x-2">
                      <Button variant="outline" onClick={() => setIsNewCampaignOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleNewCampaignSubmit} className="bg-accent hover:bg-accent/90">
                        Create Campaign
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        {/* Impact Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-primary">{mockImpactStats.totalDonors.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Total Donors</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-accent">{mockImpactStats.totalDonations.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Donations</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-destructive">{mockImpactStats.livesImpacted.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Lives Impacted</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-chart-2">{mockImpactStats.activeCampaigns}</p>
                <p className="text-sm text-muted-foreground">Active Campaigns</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-chart-3">{mockImpactStats.totalVolunteers}</p>
                <p className="text-sm text-muted-foreground">Volunteers</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-chart-4">{mockImpactStats.partneredHospitals}</p>
                <p className="text-sm text-muted-foreground">Partner Hospitals</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
            <TabsTrigger value="volunteers">Volunteers</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Active Campaigns */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5 text-primary" />
                    Active Campaigns
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockCampaigns
                      .filter((campaign) => campaign.status === "active" || campaign.status === "urgent")
                      .map((campaign) => (
                        <div key={campaign.id} className="p-3 border rounded-lg">
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-medium">{campaign.name}</h4>
                            <Badge variant={getStatusColor(campaign.status) as any}>
                              {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">{campaign.location}</p>
                          <div className="flex items-center justify-between text-sm">
                            <span>
                              Progress: {campaign.completedDonations}/{campaign.targetDonors}
                            </span>
                            <span>{campaign.volunteers} volunteers</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2 mt-2">
                            <div
                              className="h-2 rounded-full bg-primary"
                              style={{
                                width: `${Math.min((campaign.completedDonations / campaign.targetDonors) * 100, 100)}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>

              {/* Top Volunteers */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-accent" />
                    Top Volunteers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockVolunteers
                      .filter((volunteer) => volunteer.status === "active")
                      .sort((a, b) => b.totalHours - a.totalHours)
                      .map((volunteer) => (
                        <div key={volunteer.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{volunteer.name}</p>
                            <p className="text-sm text-muted-foreground">{volunteer.role}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium">{volunteer.totalHours} hours</p>
                            <p className="text-sm text-muted-foreground">{volunteer.activeCampaigns} campaigns</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-4 gap-4">
                  <Button variant="outline" className="h-20 flex-col bg-transparent">
                    <Megaphone className="h-6 w-6 mb-2 text-destructive" />
                    Emergency Broadcast
                  </Button>
                  <Button variant="outline" className="h-20 flex-col bg-transparent">
                    <BarChart3 className="h-6 w-6 mb-2 text-primary" />
                    Generate Report
                  </Button>
                  <Button variant="outline" className="h-20 flex-col bg-transparent">
                    <Users className="h-6 w-6 mb-2 text-accent" />
                    Recruit Volunteers
                  </Button>
                  <Button variant="outline" className="h-20 flex-col bg-transparent">
                    <Calendar className="h-6 w-6 mb-2 text-chart-2" />
                    Schedule Event
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="campaigns" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Campaign Management</h2>
              <div className="flex space-x-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Campaigns</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-6">
              {mockCampaigns.map((campaign) => (
                <Card key={campaign.id} className="border-l-4 border-l-primary">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Target className="h-5 w-5 text-primary" />
                          {campaign.name}
                        </CardTitle>
                        <CardDescription>
                          {campaign.type} • {campaign.location}
                        </CardDescription>
                      </div>
                      <Badge variant={getStatusColor(campaign.status) as any}>
                        {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-4 gap-4 mb-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-primary">{campaign.completedDonations}</p>
                        <p className="text-sm text-muted-foreground">Completed</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-accent">{campaign.registeredDonors}</p>
                        <p className="text-sm text-muted-foreground">Registered</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-chart-2">{campaign.targetDonors}</p>
                        <p className="text-sm text-muted-foreground">Target</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-chart-3">{campaign.volunteers}</p>
                        <p className="text-sm text-muted-foreground">Volunteers</p>
                      </div>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3 mb-4">
                      <div
                        className="h-3 rounded-full bg-primary"
                        style={{
                          width: `${Math.min((campaign.completedDonations / campaign.targetDonors) * 100, 100)}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          {new Date(campaign.startDate).toLocaleDateString()} -{" "}
                          {new Date(campaign.endDate).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {campaign.location}
                        </span>
                      </div>
                      <div className="flex space-x-2">
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                        <Button size="sm" className="bg-accent hover:bg-accent/90">
                          Manage
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="volunteers" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Volunteer Management</h2>
              <div className="flex space-x-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Volunteers</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Active Campaigns</TableHead>
                    <TableHead>Total Hours</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockVolunteers.map((volunteer) => (
                    <TableRow key={volunteer.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{volunteer.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Joined {new Date(volunteer.joinDate).toLocaleDateString()}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{volunteer.role}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <p className="text-sm flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            {volunteer.email}
                          </p>
                          <p className="text-sm flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {volunteer.phone}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>{volunteer.activeCampaigns}</TableCell>
                      <TableCell>{volunteer.totalHours}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(volunteer.status) as any}>
                          {volunteer.status.charAt(0).toUpperCase() + volunteer.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button variant="outline" size="sm">
                            View
                          </Button>
                          <Button size="sm" className="bg-accent hover:bg-accent/90">
                            Assign
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <h2 className="text-2xl font-semibold">Impact Analytics</h2>

            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Monthly Performance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span>Donations This Month</span>
                      <span className="font-bold text-primary">234</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>New Donors Registered</span>
                      <span className="font-bold text-accent">89</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Campaigns Completed</span>
                      <span className="font-bold text-chart-2">5</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Volunteer Hours</span>
                      <span className="font-bold text-chart-3">1,247</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-accent" />
                    Campaign Success Rate
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span>Blood Drives</span>
                        <span>92%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="h-2 rounded-full bg-primary" style={{ width: "92%" }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span>Awareness Campaigns</span>
                        <span>87%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="h-2 rounded-full bg-accent" style={{ width: "87%" }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span>Emergency Appeals</span>
                        <span>95%</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="h-2 rounded-full bg-chart-2" style={{ width: "95%" }} />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
