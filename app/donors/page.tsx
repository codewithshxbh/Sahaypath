import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Heart, MapPin, Clock, Users, Calendar } from "lucide-react"
import Link from "next/link"
import { Navbar } from "@/components/navbar"

export default function DonorsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Header Section */}
      <section className="py-12 px-6 bg-gray-50">
        <div className="container mx-auto">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Donation Requests</h1>
              <p className="text-xl text-gray-600">Hospital-approved blood donation requests</p>
            </div>
            <Link href="/donors/new-request">
              <Button size="lg" className="bg-green-600 hover:bg-green-700 text-white">
                <Heart className="h-5 w-5 mr-2" />
                New Request
              </Button>
            </Link>
          </div>
          
          {/* Tabs */}
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="border-b">
              <div className="flex">
                <button className="px-6 py-4 text-blue-600 border-b-2 border-blue-600 font-medium bg-blue-50">
                  All Requests
                </button>
                <button className="px-6 py-4 text-gray-500 hover:text-gray-700 font-medium">
                  My Applications
                </button>
              </div>
            </div>
            
            {/* Tab Content */}
            <div className="p-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                <Card className="border-l-4 border-l-red-500 shadow-sm hover:shadow-md transition-shadow bg-white h-full">
                  <CardContent className="p-6 h-full flex flex-col">
                    <div className="flex justify-between items-start mb-3">
                      <div className="font-semibold text-lg text-gray-900">Blood Type: O-</div>
                      <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-medium">URGENT</span>
                    </div>
                    <div className="space-y-2 mb-4 flex-1">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4" />
                        AIIMS, New Delhi
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4" />
                        Posted 2 hours ago
                      </div>
                      <div className="text-sm text-gray-600">
                        Emergency surgery required. Patient in critical condition.
                      </div>
                    </div>
                    <Button className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg mt-auto">
                      <Heart className="mr-2 h-4 w-4" />
                      Claim Request
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-orange-500 shadow-sm hover:shadow-md transition-shadow bg-white h-full">
                  <CardContent className="p-6 h-full flex flex-col">
                    <div className="flex justify-between items-start mb-3">
                      <div className="font-semibold text-lg text-gray-900">Blood Type: A+</div>
                      <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm font-medium">HIGH</span>
                    </div>
                    <div className="space-y-2 mb-4 flex-1">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4" />
                        Apollo Hospital, Mumbai
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4" />
                        Posted 4 hours ago
                      </div>
                      <div className="text-sm text-gray-600">Cancer patient needs blood transfusion for chemotherapy.</div>
                    </div>
                    <Button className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold py-3 rounded-lg mt-auto">
                      <Heart className="mr-2 h-4 w-4" />
                      Claim Request
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-yellow-500 shadow-sm hover:shadow-md transition-shadow bg-white h-full">
                  <CardContent className="p-6 h-full flex flex-col">
                    <div className="flex justify-between items-start mb-3">
                      <div className="font-semibold text-lg text-gray-900">Blood Type: B+</div>
                      <span className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm font-medium">
                        MEDIUM
                      </span>
                    </div>
                    <div className="space-y-2 mb-4 flex-1">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4" />
                        Fortis Hospital, Bangalore
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4" />
                        Posted 6 hours ago
                      </div>
                      <div className="text-sm text-gray-600">Scheduled surgery tomorrow morning. Need 2 units.</div>
                    </div>
                    <Button className="w-full bg-yellow-600 hover:bg-yellow-700 text-white font-semibold py-3 rounded-lg mt-auto">
                      <Heart className="mr-2 h-4 w-4" />
                      Claim Request
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow bg-white h-full">
                  <CardContent className="p-6 h-full flex flex-col">
                    <div className="flex justify-between items-start mb-3">
                      <div className="font-semibold text-lg text-gray-900">Blood Type: AB-</div>
                      <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">HIGH</span>
                    </div>
                    <div className="space-y-2 mb-4 flex-1">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4" />
                        Max Hospital, Delhi
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4" />
                        Posted 8 hours ago
                      </div>
                      <div className="text-sm text-gray-600">Rare blood type needed for accident victim.</div>
                    </div>
                    <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg mt-auto">
                      <Heart className="mr-2 h-4 w-4" />
                      Claim Request
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-green-500 shadow-sm hover:shadow-md transition-shadow bg-white h-full">
                  <CardContent className="p-6 h-full flex flex-col">
                    <div className="flex justify-between items-start mb-3">
                      <div className="font-semibold text-lg text-gray-900">Blood Type: O+</div>
                      <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">MEDIUM</span>
                    </div>
                    <div className="space-y-2 mb-4 flex-1">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4" />
                        Lilavati Hospital, Mumbai
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4" />
                        Posted 10 hours ago
                      </div>
                      <div className="text-sm text-gray-600">Maternity case. Expecting complications during delivery.</div>
                    </div>
                    <Button className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg mt-auto">
                      <Heart className="mr-2 h-4 w-4" />
                      Claim Request
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-purple-500 shadow-sm hover:shadow-md transition-shadow bg-white h-full">
                  <CardContent className="p-6 h-full flex flex-col">
                    <div className="flex justify-between items-start mb-3">
                      <div className="font-semibold text-lg text-gray-900">Blood Type: A-</div>
                      <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-medium">LOW</span>
                    </div>
                    <div className="space-y-2 mb-4 flex-1">
                      <div className="flex items-center gap-2 text-gray-600">
                        <MapPin className="h-4 w-4" />
                        CMC Hospital, Chennai
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <Calendar className="h-4 w-4" />
                        Posted 1 day ago
                      </div>
                      <div className="text-sm text-gray-600">Routine surgery scheduled for next week.</div>
                    </div>
                    <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-lg mt-auto">
                      <Heart className="mr-2 h-4 w-4" />
                      Claim Request
                    </Button>
                  </CardContent>
                </Card>
              </div>
              
              {/* Recommended Section */}
              <div className="mt-12 pt-8 border-t">
                <h3 className="text-2xl font-bold mb-6 text-gray-900">Recommended for You</h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                  <Card className="border-l-4 border-l-green-500 shadow-sm hover:shadow-md transition-shadow bg-white">
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start mb-3">
                        <div className="font-semibold text-lg text-gray-900">Blood Type: O+</div>
                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">MATCH</span>
                      </div>
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-gray-600">
                          <MapPin className="h-4 w-4" />
                          Metro Hospital, 2.5 km away
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar className="h-4 w-4" />
                          Posted 1 hour ago
                        </div>
                        <div className="text-sm text-gray-600">
                          Your blood type match - Emergency surgery required.
                        </div>
                      </div>
                      <Button className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg">
                        <Heart className="mr-2 h-4 w-4" />
                        Claim Request
                      </Button>
                    </CardContent>
                  </Card>

                  <Card className="border-l-4 border-l-blue-500 shadow-sm hover:shadow-md transition-shadow bg-white">
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start mb-3">
                        <div className="font-semibold text-lg text-gray-900">Blood Type: O+</div>
                        <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">NEARBY</span>
                      </div>
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-gray-600">
                          <MapPin className="h-4 w-4" />
                          City Hospital, 1.2 km away
                        </div>
                        <div className="flex items-center gap-2 text-gray-600">
                          <Calendar className="h-4 w-4" />
                          Posted 3 hours ago
                        </div>
                        <div className="text-sm text-gray-600">
                          Close to your location - Routine surgery scheduled.
                        </div>
                      </div>
                      <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-lg">
                        <Heart className="mr-2 h-4 w-4" />
                        Claim Request
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}