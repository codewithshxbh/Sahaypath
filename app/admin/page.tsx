"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Shield,
  Users,
  FileCheck,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  MoreHorizontal,
  Search,
  Filter,
  Download,
  RefreshCw,
  UserCheck,
  Building2,
  Heart,
  Clock,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { withAuth } from "@/lib/auth-context"
import { api } from "@/lib/api"
import { useRouter } from "next/navigation"

function AdminDashboard() {
  const { user, isLoading, logout } = useAuth()
  const { toast } = useToast()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("overview")
  const [verifications, setVerifications] = useState<any[]>([])
  const [users, setUsers] = useState<any[]>([])
  const [selectedVerification, setSelectedVerification] = useState<any>(null)
  const [isViewDocDialogOpen, setIsViewDocDialogOpen] = useState(false)
  const [verificationFilter, setVerificationFilter] = useState("all")
  const [userFilter, setUserFilter] = useState("all")
  const [searchTerm, setSearchTerm] = useState("")
  const [stats, setStats] = useState({
    totalUsers: 0,
    pendingVerifications: 0,
    verifiedUsers: 0,
    totalDonations: 0
  })
  const [isLoadingData, setIsLoadingData] = useState(false)

  const loadAdminData = async () => {
    try {
      setIsLoadingData(true)
      
      // Load stats
      const statsData = await api.getAdminStats()
      setStats(statsData)
      
      // Load verifications
      const verificationsData = await api.getAdminVerifications()
      setVerifications(verificationsData)
      
      // Load users
      const usersData = await api.getAdminUsers()
      console.log('👥 Admin users data:', usersData)
      console.log('📋 First user sample:', usersData[0])
      setUsers(usersData)
      
    } catch (error) {
      toast({
        title: "Loading Failed",
        description: "Failed to load admin data",
        variant: "destructive"
      })
    } finally {
      setIsLoadingData(false)
    }
  }

  // Check if user is admin
  useEffect(() => {
    if (!isLoading && !user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to access the admin panel",
        variant: "destructive"
      })
      router.push('/auth/signin')
      return
    }
    
    if (user && user.role !== "admin") {
      toast({
        title: "Access Denied",
        description: "You don't have admin privileges",
        variant: "destructive"
      })
      router.push('/dashboard')
      return
    }
    
    if (user && user.role === "admin") {
      loadAdminData()
    }
  }, [user, isLoading, router, toast])

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    )
  }

  // Redirect if not logged in
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h1>
          <p className="text-gray-600 mb-4">Please log in to access the admin dashboard.</p>
          <button 
            onClick={() => router.push('/auth/signin')}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    )
  }

  // Show access denied if not admin
  if (user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-gray-600">You don't have admin privileges</p>
        </div>
      </div>
    )
  }

  const handleVerificationAction = async (verificationId: string, action: "verify" | "reject", reason?: string) => {
    try {
      await api.updateVerificationStatus(verificationId, action === "verify" ? "verified" : "rejected", reason)
      
      // Reload verifications
      const updatedVerifications = await api.getAdminVerifications()
      setVerifications(updatedVerifications)

      toast({
        title: action === "verify" ? "Document Verified" : "Document Rejected",
        description: `Verification has been ${action === "verify" ? "approved" : "rejected"} successfully`,
      })
    } catch (error: any) {
      toast({
        title: "Action Failed",
        description: error.message || "Failed to update verification status",
        variant: "destructive"
      })
    }
  }

  const getVerificationStatusIcon = (status: string) => {
    switch (status) {
      case "verified":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-600" />
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "verified":
        return "bg-green-100 text-green-800 border-green-200"
      case "rejected":
        return "bg-red-100 text-red-800 border-red-200"
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const filteredVerifications = verifications.filter(v => {
    const matchesFilter = verificationFilter === "all" || v.verification_status === verificationFilter
    const matchesSearch = v.user_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         v.user_email?.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const filteredUsers = users.filter(u => {
    const matchesFilter = userFilter === "all" || u.user_type === userFilter
    const matchesSearch = u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesFilter && matchesSearch
  })

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-end">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.reload()}
                className="flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={async () => {
                  await logout()
                  router.push('/')
                }}
                className="flex items-center gap-2"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-gray-400">सहायPath System Administration</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-5 gap-6 mb-8">
          <Card className="bg-gray-800 border border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Users</p>
                  <p className="text-3xl font-bold text-blue-400">{stats.totalUsers}</p>
                </div>
                <Users className="h-8 w-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Verified Users</p>
                  <p className="text-3xl font-bold text-green-400">{stats.verifiedUsers}</p>
                </div>
                <UserCheck className="h-8 w-8 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Unverified</p>
                  <p className="text-3xl font-bold text-gray-400">{stats.totalUsers - stats.verifiedUsers}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Pending Verifications</p>
                  <p className="text-3xl font-bold text-yellow-400">{stats.pendingVerifications}</p>
                </div>
                <FileCheck className="h-8 w-8 text-yellow-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Donations</p>
                  <p className="text-3xl font-bold text-red-400">{stats.totalDonations}</p>
                </div>
                <Heart className="h-8 w-8 text-red-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-gray-800 border-gray-700">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="verifications">
              Document Verifications
              {stats.pendingVerifications > 0 && (
                <Badge className="ml-2 bg-yellow-100 text-yellow-800 text-xs">
                  {stats.pendingVerifications}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="users">User Management</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="bg-gray-800 border border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Recent Verifications</CardTitle>
                  <CardDescription className="text-gray-400">Latest document verification requests</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {verifications.slice(0, 5).map((verification) => (
                      <div key={verification.id} className="flex items-center justify-between p-3 border border-gray-700 rounded-lg bg-gray-700">
                        <div className="flex items-center gap-3">
                          {getVerificationStatusIcon(verification.verification_status)}
                          <div>
                            <p className="font-medium text-sm text-white">{verification.user_name}</p>
                            <p className="text-xs text-gray-400">{verification.verification_type?.replace(/_/g, ' ').toUpperCase() || 'N/A'}</p>
                          </div>
                        </div>
                        <Badge className={getStatusBadgeColor(verification.verification_status)}>
                          {verification.verification_status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gray-800 border border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">System Health</CardTitle>
                  <CardDescription className="text-gray-400">Current system status</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">Database</span>
                    <Badge className="bg-green-900 text-green-300 border-green-700">Healthy</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">API Services</span>
                    <Badge className="bg-green-900 text-green-300 border-green-700">Operational</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">OCR Processing</span>
                    <Badge className="bg-green-900 text-green-300 border-green-700">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-300">Email Service</span>
                    <Badge className="bg-yellow-900 text-yellow-300 border-yellow-700">Monitoring</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="verifications" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-white">Document Verifications</h2>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-gray-500" />
                  <Input
                    placeholder="Search verifications..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-64"
                  />
                </div>
                <Select value={verificationFilter} onValueChange={setVerificationFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Card className="bg-gray-800 border border-gray-700">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-700">
                    <TableHead className="text-gray-300">User</TableHead>
                    <TableHead className="text-gray-300">Document Type</TableHead>
                    <TableHead className="text-gray-300">Status</TableHead>
                    <TableHead className="text-gray-300">Uploaded</TableHead>
                    <TableHead className="text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredVerifications.map((verification) => (
                    <TableRow key={verification.id} className="border-gray-700">
                      <TableCell>
                        <div>
                          <p className="font-medium text-white">{verification.user_name}</p>
                          <p className="text-sm text-gray-400">{verification.user_email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-gray-600 text-gray-300">
                          {verification.verification_type?.replace(/_/g, ' ').toUpperCase() || 'N/A'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getVerificationStatusIcon(verification.verification_status)}
                          <Badge className={getStatusBadgeColor(verification.verification_status)}>
                            {verification.verification_status}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-gray-300">
                          {new Date(verification.created_at).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(verification.created_at).toLocaleTimeString()}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedVerification(verification)
                              setIsViewDocDialogOpen(true)
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {verification.verification_status === "pending" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-green-600 hover:text-green-700"
                                onClick={() => handleVerificationAction(verification.id, "verify")}
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => {
                                  const reason = prompt("Enter rejection reason:")
                                  if (reason) {
                                    handleVerificationAction(verification.id, "reject", reason)
                                  }
                                }}
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-white">User Management</h2>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-gray-500" />
                  <Input
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-64"
                  />
                </div>
                <Select value={userFilter} onValueChange={setUserFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    <SelectItem value="user">Donors</SelectItem>
                    <SelectItem value="hospital">Hospitals</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Card className="bg-gray-800 border border-gray-700">
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-700">
                    <TableHead className="text-gray-300">User</TableHead>
                    <TableHead className="text-gray-300">Role</TableHead>
                    <TableHead className="text-gray-300">Verification</TableHead>
                    <TableHead className="text-gray-300">Activity</TableHead>
                    <TableHead className="text-gray-300">Joined</TableHead>
                    <TableHead className="text-gray-300">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id} className="border-gray-700">
                      <TableCell>
                        <div>
                          <p className="font-medium text-white">{user.email}</p>
                          <p className="text-sm text-gray-400">{user.phone || 'N/A'}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {user.user_type === "hospital" ? (
                            <Building2 className="h-4 w-4 text-gray-300" />
                          ) : (
                            <Users className="h-4 w-4 text-gray-300" />
                          )}
                          <Badge variant="outline" className="border-gray-600 text-gray-300">
                            {user.user_type || 'user'}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusBadgeColor(user.verification_status || 'unverified')}>
                          {user.verification_status || 'unverified'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-gray-300">donations</p>
                        <p className="text-xs text-gray-500">
                          Last: {user.updated_at ? new Date(user.updated_at).toLocaleDateString() : 'Never'}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-gray-300">
                          {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A'}
                        </p>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem>View Profile</DropdownMenuItem>
                            <DropdownMenuItem>Send Message</DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600">
                              Suspend User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* View Document Dialog */}
      <Dialog open={isViewDocDialogOpen} onOpenChange={setIsViewDocDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Document Verification Details</DialogTitle>
            <DialogDescription>
              Review the uploaded document and extracted information
            </DialogDescription>
          </DialogHeader>
          {selectedVerification && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">User</Label>
                  <p className="break-words">{selectedVerification.user_name || 'N/A'}</p>
                  <p className="text-sm text-gray-600 break-all">{selectedVerification.user_email || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">Document Type</Label>
                  <p>{(selectedVerification.verification_type || selectedVerification.doc_type || 'N/A').replace(/_/g, ' ').toUpperCase()}</p>
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium">Extracted Information</Label>
                <div className="mt-2 p-3 bg-gray-50 rounded-lg max-h-48 overflow-y-auto">
                  <pre className="text-sm whitespace-pre-wrap break-words">
                    {JSON.stringify(selectedVerification.extracted_data || {}, null, 2)}
                  </pre>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Uploaded File</Label>
                <p className="text-sm text-blue-600 break-all">{selectedVerification.document_path || 'N/A'}</p>
              </div>

              {selectedVerification.verification_status === "rejected" && selectedVerification.rejection_reason && (
                <div>
                  <Label className="text-sm font-medium">Rejection Reason</Label>
                  <p className="text-sm text-red-600 break-words">{selectedVerification.rejection_reason}</p>
                </div>
              )}

              <Separator className="my-4" />

              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => setIsViewDocDialogOpen(false)}
                  className="flex-1 min-w-0"
                >
                  Close
                </Button>
                {selectedVerification.verification_status === "pending" && (
                  <>
                    <Button
                      onClick={() => {
                        handleVerificationAction(selectedVerification.id, "verify")
                        setIsViewDocDialogOpen(false)
                      }}
                      className="flex-1 min-w-0 bg-green-600 hover:bg-green-700 text-white"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        const reason = prompt("Enter rejection reason:")
                        if (reason) {
                          handleVerificationAction(selectedVerification.id, "reject", reason)
                          setIsViewDocDialogOpen(false)
                        }
                      }}
                      className="flex-1 min-w-0"
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminDashboard