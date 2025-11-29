"use client"

import { useState, useEffect } from "react"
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
  Hospital,
  Plus,
  Users,
  AlertTriangle,
  Clock,
  TrendingUp,
  Activity,
  Calendar,
  Phone,
  Mail,
  MapPin,
  BarChart3,
  Loader2,
} from "lucide-react"
import Link from "next/link"
import { useAuth, withAuth } from "@/lib/auth-context"
import { api, DonationRequest, BloodInventory, HospitalProfile, handleApiError, showSuccessMessage } from "@/lib/api"

const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]

function HospitalDashboard() {
  const { user, profile } = useAuth()
  const hospitalProfile = profile as HospitalProfile
  
  const [activeTab, setActiveTab] = useState("overview")
  const [isNewRequestOpen, setIsNewRequestOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Data states
  const [inventory, setInventory] = useState<BloodInventory[]>([])
  const [requests, setRequests] = useState<DonationRequest[]>([])
  const [availableDonors, setAvailableDonors] = useState<any[]>([])
  
  // Stats
  const [stats, setStats] = useState({
    activeRequests: 0,
    availableDonors: 0,
    lowStockItems: 0,
    monthlyDonations: 0
  })
  const [newRequest, setNewRequest] = useState({
    patientName: "",
    patientId: "",
    bloodType: "",
    units: "",
    urgency: "",
    department: "",
    doctor: "",
    requiredBy: "",
    medicalReason: "",
  })

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)
      
      // Load hospital data in parallel
      const [inventoryData, requestsData, donorsData] = await Promise.all([
        api.getHospitalInventory().catch(() => []),
        api.getDonationRequests().catch(() => []),
        api.getAvailableDonors().catch(() => [])
      ])
      
      setInventory(inventoryData)
      setRequests(requestsData)
      setAvailableDonors(donorsData)
      
      // Calculate stats
      const activeRequestsCount = requestsData.filter((r: DonationRequest) => r.status === 'pending').length
      const lowStockCount = inventoryData.filter((item: BloodInventory) => 
        item.units_available < 10 // Assume minimum of 10 units
      ).length
      
      setStats({
        activeRequests: activeRequestsCount,
        availableDonors: donorsData.length,
        lowStockItems: lowStockCount,
        monthlyDonations: 89 // This would come from analytics
      })
      
    } catch (error) {
      handleApiError(error as Error, "Failed to load dashboard data")
    } finally {
      setIsLoading(false)
    }
  }

  const handleNewRequestSubmit = async () => {
    if (!newRequest.patientName || !newRequest.bloodType || !newRequest.units || 
        !newRequest.urgency || !newRequest.department || !newRequest.doctor || 
        !newRequest.requiredBy || !newRequest.medicalReason) {
      handleApiError(new Error("Please fill in all required fields"))
      return
    }

    setIsSubmitting(true)
    try {
      const requestData = {
        patient_name: newRequest.patientName,
        patient_id: newRequest.patientId,
        blood_type: newRequest.bloodType,
        units_needed: parseInt(newRequest.units),
        urgency_level: newRequest.urgency as 'critical' | 'urgent' | 'routine',
        medical_reason: newRequest.medicalReason,
        required_by: newRequest.requiredBy,
        department: newRequest.department,
        doctor_name: newRequest.doctor,
        status: 'pending' as const
      }

      await api.createDonationRequest(requestData)
      showSuccessMessage("Blood request created successfully!")
      setIsNewRequestOpen(false)
      
      // Reset form
      setNewRequest({
        patientName: "",
        patientId: "",
        bloodType: "",
        units: "",
        urgency: "",
        department: "",
        doctor: "",
        requiredBy: "",
        medicalReason: "",
      })
      
      // Reload data
      loadDashboardData()
    } catch (error) {
      handleApiError(error as Error, "Failed to create blood request")
    } finally {
      setIsSubmitting(false)
    }
  }

  const getInventoryStatus = (current: number, minimum = 10) => {
    if (current < minimum * 0.5) return "critical"
    if (current < minimum) return "low"
    return "good"
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "critical":
        return "destructive"
      case "low":
        return "orange"
      case "good":
        return "secondary"
      case "pending":
        return "primary"
      case "matched":
        return "accent"
      case "completed":
        return "secondary"
      default:
        return "secondary"
    }
  }

  const formatInventoryData = (inventoryData: BloodInventory[]) => {
    const inventoryMap = inventoryData.reduce((acc, item) => {
      acc[item.blood_type] = item.units_available
      return acc
    }, {} as Record<string, number>)

    return bloodTypes.map(type => ({
      bloodType: type,
      current: inventoryMap[type] || 0,
      minimum: 10, // Default minimum
      status: getInventoryStatus(inventoryMap[type] || 0)
    }))
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-2">Loading hospital dashboard...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <Hospital className="h-8 w-8 text-primary" />
              <div>
                <span className="text-2xl font-bold text-foreground">सहायPath</span>
                <p className="text-sm text-muted-foreground">AIIMS Hospital Portal</p>
              </div>
            </Link>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm">
                <Activity className="h-4 w-4 mr-2" />
                Emergency Alert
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
              <h1 className="text-3xl font-bold text-balance">Hospital Dashboard</h1>
              <p className="text-muted-foreground">
                Manage blood inventory, donation requests, and coordinate with donors.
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
                  <DialogTitle>Create Blood Request</DialogTitle>
                  <DialogDescription>Submit a new blood donation request for a patient.</DialogDescription>
                </DialogHeader>
                <div className="space-y-6 py-4">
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
                      <Label htmlFor="patientId">Patient ID *</Label>
                      <Input
                        id="patientId"
                        value={newRequest.patientId}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, patientId: e.target.value }))}
                        placeholder="Enter patient ID"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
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
                    <div className="space-y-2">
                      <Label htmlFor="units">Units Required *</Label>
                      <Input
                        id="units"
                        type="number"
                        value={newRequest.units}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, units: e.target.value }))}
                        placeholder="Number of units"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="urgency">Urgency *</Label>
                      <Select
                        value={newRequest.urgency}
                        onValueChange={(value) => setNewRequest((prev) => ({ ...prev, urgency: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select urgency" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="critical">Critical (2 hours)</SelectItem>
                          <SelectItem value="urgent">Urgent (24 hours)</SelectItem>
                          <SelectItem value="routine">Routine (1 week)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="department">Department *</Label>
                      <Select
                        value={newRequest.department}
                        onValueChange={(value) => setNewRequest((prev) => ({ ...prev, department: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="emergency">Emergency</SelectItem>
                          <SelectItem value="surgery">Surgery</SelectItem>
                          <SelectItem value="oncology">Oncology</SelectItem>
                          <SelectItem value="cardiology">Cardiology</SelectItem>
                          <SelectItem value="orthopedics">Orthopedics</SelectItem>
                          <SelectItem value="icu">ICU</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="doctor">Requesting Doctor *</Label>
                      <Input
                        id="doctor"
                        value={newRequest.doctor}
                        onChange={(e) => setNewRequest((prev) => ({ ...prev, doctor: e.target.value }))}
                        placeholder="Dr. Name"
                      />
                    </div>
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

                  <div className="space-y-2">
                    <Label htmlFor="medicalReason">Medical Reason *</Label>
                    <Textarea
                      id="medicalReason"
                      value={newRequest.medicalReason}
                      onChange={(e) => setNewRequest((prev) => ({ ...prev, medicalReason: e.target.value }))}
                      placeholder="Describe the medical condition and reason for blood requirement"
                      rows={4}
                    />
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={() => setIsNewRequestOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleNewRequestSubmit} 
                      className="bg-accent hover:bg-accent/90"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating...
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
                  <p className="text-2xl font-bold text-primary">{stats.activeRequests}</p>
                </div>
                <Clock className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Available Donors</p>
                  <p className="text-2xl font-bold text-accent">{stats.availableDonors}</p>
                </div>
                <Users className="h-8 w-8 text-accent" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Low Stock Items</p>
                  <p className="text-2xl font-bold text-destructive">{stats.lowStockItems}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-destructive" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">This Month</p>
                  <p className="text-2xl font-bold text-chart-2">{stats.monthlyDonations}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-chart-2" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="inventory">Inventory</TabsTrigger>
            <TabsTrigger value="requests">Requests</TabsTrigger>
            <TabsTrigger value="donors">Donors</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Recent Requests */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-primary" />
                    Recent Requests
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {requests.slice(0, 3).map((request) => (
                      <div key={request.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{request.patient_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {request.blood_type} • {request.units_needed} units • {request.department}
                          </p>
                        </div>
                        <Badge variant={getStatusColor(request.status) as any}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Critical Inventory */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-destructive" />
                    Critical Inventory
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {formatInventoryData(inventory)
                      .filter((item) => item.status === "critical" || item.status === "low")
                      .map((item) => (
                        <div key={item.bloodType} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{item.bloodType}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.current} units (Min: {item.minimum})
                            </p>
                          </div>
                          <Badge variant={getStatusColor(item.status) as any}>
                            {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                          </Badge>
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
                    <AlertTriangle className="h-6 w-6 mb-2 text-destructive" />
                    Emergency Alert
                  </Button>
                  <Button variant="outline" className="h-20 flex-col bg-transparent">
                    <BarChart3 className="h-6 w-6 mb-2 text-primary" />
                    Generate Report
                  </Button>
                  <Button variant="outline" className="h-20 flex-col bg-transparent">
                    <Users className="h-6 w-6 mb-2 text-accent" />
                    Contact Donors
                  </Button>
                  <Button variant="outline" className="h-20 flex-col bg-transparent">
                    <Calendar className="h-6 w-6 mb-2 text-chart-2" />
                    Schedule Drive
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="inventory" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Blood Inventory</h2>
              <Button variant="outline">
                <TrendingUp className="h-4 w-4 mr-2" />
                View Analytics
              </Button>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
              {formatInventoryData(inventory).map((item) => (
                <Card key={item.bloodType} className="relative">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold">{item.bloodType}</h3>
                      <Badge variant={getStatusColor(item.status) as any}>
                        {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Current Stock:</span>
                        <span className="font-medium">{item.current} units</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Minimum Required:</span>
                        <span className="font-medium">{item.minimum} units</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            item.status === "critical"
                              ? "bg-destructive"
                              : item.status === "low"
                                ? "bg-orange-500"
                                : "bg-primary"
                          }`}
                          style={{ width: `${Math.min((item.current / item.minimum) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="requests" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Blood Requests</h2>
              <div className="flex space-x-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Requests</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="matched">Matched</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Request ID</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Blood Type</TableHead>
                    <TableHead>Units</TableHead>
                    <TableHead>Urgency</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">#{request.id}</TableCell>
                      <TableCell>
                        <div>
                          <p className="font-medium">{request.patient_name}</p>
                          <p className="text-sm text-muted-foreground">{request.patient_id || 'N/A'}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{request.blood_type}</Badge>
                      </TableCell>
                      <TableCell>{request.units_needed}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(request.urgency_level) as any}>
                          {request.urgency_level.charAt(0).toUpperCase() + request.urgency_level.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>{request.department}</TableCell>
                      <TableCell>
                        <Badge variant={getStatusColor(request.status) as any}>
                          {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
                          <Button variant="outline" size="sm">
                            View
                          </Button>
                          {request.status === "pending" && (
                            <Button size="sm" className="bg-accent hover:bg-accent/90">
                              Find Donors
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="donors" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold">Available Donors</h2>
              <div className="flex space-x-2">
                <Select defaultValue="all">
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Blood Types</SelectItem>
                    {bloodTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline">
                  <MapPin className="h-4 w-4 mr-2" />
                  Nearby Only
                </Button>
              </div>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableDonors.map((donor) => (
                <Card key={donor.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Users className="h-5 w-5 text-primary" />
                          Anonymous Donor
                        </CardTitle>
                        <CardDescription>{donor.location || 'Location not specified'}</CardDescription>
                      </div>
                      <Badge variant="outline">{donor.blood_type}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Total Donations:</span>
                        <span className="font-medium">{donor.total_donations}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Last Donation:</span>
                        <span className="font-medium">
                          {donor.last_donation_date 
                            ? new Date(donor.last_donation_date).toLocaleDateString()
                            : 'Never'
                          }
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Status:</span>
                        <Badge variant={donor.availability_status === "available" ? "secondary" : "primary"}>
                          {donor.availability_status?.charAt(0).toUpperCase() + donor.availability_status?.slice(1)}
                        </Badge>
                      </div>
                      <div className="flex space-x-2 pt-2">
                        <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                          <Phone className="h-4 w-4 mr-2" />
                          Call
                        </Button>
                        <Button size="sm" className="flex-1 bg-accent hover:bg-accent/90">
                          <Mail className="h-4 w-4 mr-2" />
                          Contact
                        </Button>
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

export default withAuth(HospitalDashboard, ['hospital'])
