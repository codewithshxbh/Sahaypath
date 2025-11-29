import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Hospital, BarChart3, Users, MapPin, Shield } from "lucide-react"
import Link from "next/link"
import { Navbar } from "@/components/navbar"

export default function HospitalsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <Navbar />

      <section className="py-12 px-6 bg-white">
        <div className="container mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-2">For Hospitals</h1>
          <p className="text-xl text-gray-600">Manage donor requests, needy requests, and get detailed analytics about your area's healthcare needs.</p>
        </div>
      </section>

      <section className="py-20 px-6 bg-white">
        <div className="container mx-auto text-center">
          <h2 className="text-4xl font-bold mb-6 text-gray-900">Hospital Management Portal</h2>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            This section is specifically designed for hospital administrators and medical staff. 
            Please contact our team for access to the hospital management dashboard.
          </p>
          <Link href="/auth/signup">
            <Button
              size="lg"
              className="bg-blue-600 hover:bg-blue-700 text-white text-lg px-10 py-6 rounded-lg font-semibold"
            >
              <Hospital className="mr-2 h-5 w-5" />
              Request Hospital Access
            </Button>
          </Link>
        </div>
      </section>
    </div>
  )
}
