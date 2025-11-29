"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Heart, Users, Hospital } from "lucide-react"
import Link from "next/link"
import { Navbar } from "@/components/navbar"
import { useEffect, useState } from "react"

const carouselImages = [
  {
    src: "https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=800&h=600&fit=crop&crop=center&auto=format&q=80",
    alt: "Healthcare professionals in action",
    title: "Professional Healthcare"
  },
  {
    src: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=800&h=600&fit=crop&crop=center&auto=format&q=80", 
    alt: "Blood donation process",
    title: "Life-Saving Donations"
  },
  {
    src: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop&crop=center&auto=format&q=80",
    alt: "Medical team collaboration",
    title: "Collaborative Care"
  },
  {
    src: "https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=800&h=600&fit=crop&crop=center&auto=format&q=80",
    alt: "Hospital environment", 
    title: "Modern Healthcare"
  }
]

function AutoCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => 
        prevIndex === carouselImages.length - 1 ? 0 : prevIndex + 1
      )
    }, 4000)

    return () => clearInterval(timer)
  }, [])

  return (
    <div className="relative w-full">
      <div className="aspect-[4/3] overflow-hidden rounded-2xl shadow-2xl relative">
        {carouselImages.map((image, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentIndex ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={image.src}
              alt={image.alt}
              className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent rounded-2xl"></div>
            <div className="absolute bottom-4 left-4 lg:bottom-6 lg:left-6 text-white">
              <h3 className="text-lg lg:text-xl font-semibold drop-shadow-lg">{image.title}</h3>
            </div>
          </div>
        ))}
      </div>
      
      {/* Carousel Indicators */}
      <div className="flex justify-center mt-4 space-x-2">
        {carouselImages.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              index === currentIndex 
                ? 'bg-white shadow-lg scale-125' 
                : 'bg-white/50 hover:bg-white/70'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

export default function HomePage() {

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* Hero Section with Diagonal and Carousel */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 text-white">
        {/* Enhanced Diagonal Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800">
          {/* Multiple wave layers for better visual effect */}
          <svg
            className="absolute bottom-0 left-0 right-0 w-full h-32 text-gray-50"
            preserveAspectRatio="none"
            viewBox="0 0 1440 180"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Back wave layer */}
            <path
              d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,106.7C960,117,1056,139,1152,138.7C1248,139,1344,117,1392,106.7L1440,96L1440,180L1392,180C1344,180,1248,180,1152,180C1056,180,960,180,864,180C768,180,672,180,576,180C480,180,384,180,288,180C192,180,96,180,48,180L0,180Z"
              fill="currentColor"
              opacity="0.2"
            />
            {/* Middle wave layer */}
            <path
              d="M0,128L48,138.7C96,149,192,171,288,165.3C384,160,480,128,576,122.7C672,117,768,139,864,144C960,149,1056,139,1152,128C1248,117,1344,107,1392,101.3L1440,96L1440,180L1392,180C1344,180,1248,180,1152,180C1056,180,960,180,864,180C768,180,672,180,576,180C480,180,384,180,288,180C192,180,96,180,48,180L0,180Z"
              fill="currentColor"
              opacity="0.4"
            />
            {/* Front wave layer */}
            <path
              d="M0,144L48,149.3C96,155,192,165,288,154.7C384,144,480,112,576,101.3C672,91,768,101,864,112C960,123,1056,133,1152,133.3C1248,133,1344,123,1392,117.3L1440,112L1440,180L1392,180C1344,180,1248,180,1152,180C1056,180,960,180,864,180C768,180,672,180,576,180C480,180,384,180,288,180C192,180,96,180,48,180L0,180Z"
              fill="currentColor"
              opacity="0.6"
            />
            {/* Top wave layer */}
            <path
              d="M0,160L48,154.7C96,149,192,139,288,149.3C384,160,480,192,576,197.3C672,203,768,181,864,170.7C960,160,1056,160,1152,165.3C1248,171,1344,181,1392,186.7L1440,192L1440,180L1392,180C1344,180,1248,180,1152,180C1056,180,960,180,864,180C768,180,672,180,576,180C480,180,384,180,288,180C192,180,96,180,48,180L0,180Z"
              fill="currentColor"
            />
          </svg>
          
          {/* Additional animated wave overlay */}
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row min-h-screen">
          {/* Left side - Content */}
          <div className="flex-1 flex items-center justify-center px-6 py-16 lg:py-24">
            <div className="max-w-2xl text-center lg:text-left">
              <h1 className="text-4xl md:text-6xl font-bold text-balance mb-8 leading-[1.1] tracking-tight">
                Connecting Lives Through Healthcare Donations
              </h1>
              <p className="text-lg md:text-xl text-blue-100 text-pretty mb-12 leading-relaxed">
                We connect blood and organ donors with recipients and hospitals across India, fostering life-saving
                connections and creating sustainable healthcare networks in communities.
              </p>
            </div>
          </div>

          {/* Right side - Image Carousel - Positioned Higher */}
          <div className="flex-1 flex items-start lg:items-center justify-center p-6 lg:p-12 pt-12 lg:pt-8 order-first lg:order-last">
            <div className="w-full max-w-lg lg:max-w-2xl transform lg:-translate-y-8">
              <AutoCarousel />
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-6 bg-white">
        <div className="container mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 text-center">
            <div className="space-y-3">
              <div className="text-4xl md:text-5xl font-bold tracking-tight text-blue-900">0</div>
              <div className="text-gray-600 font-medium">Active Donors</div>
            </div>
            <div className="space-y-3">
              <div className="text-4xl md:text-5xl font-bold tracking-tight text-blue-900">0</div>
              <div className="text-gray-600 font-medium">Partner Hospitals</div>
            </div>
            <div className="space-y-3">
              <div className="text-4xl md:text-5xl font-bold tracking-tight text-blue-900">0</div>
              <div className="text-gray-600 font-medium">Lives Saved</div>
            </div>
            <div className="space-y-3">
              <div className="text-4xl md:text-5xl font-bold tracking-tight text-blue-900">24/7</div>
              <div className="text-gray-600 font-medium">Emergency Support</div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions Section */}
      <section className="py-16 px-6 bg-gradient-to-r from-blue-500 to-purple-600">
        <div className="container mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Make a Difference?
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Join our community and start saving lives today
          </p>
          
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Donor Card */}
            <Card className="overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
              <CardContent className="p-8 text-center bg-gradient-to-br from-green-50 to-green-100">
                <div className="bg-green-500 text-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <Heart className="h-8 w-8" />
                </div>
                <h3 className="text-2xl font-bold text-green-800 mb-3">Become a Donor</h3>
                <p className="text-green-700 mb-6">
                  Save lives by donating blood, platelets, or registering for organ donation
                </p>
                <div className="space-y-3">
                  <Link href="/donors">
                    <Button size="lg" className="w-full bg-green-600 hover:bg-green-700">
                      View Donation Requests
                    </Button>
                  </Link>
                  <Link href="/auth/signup">
                    <Button size="lg" variant="outline" className="w-full border-green-600 text-green-600 hover:bg-green-50">
                      Sign Up to Donate
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Recipient Card */}
            <Card className="overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
              <CardContent className="p-8 text-center bg-gradient-to-br from-red-50 to-red-100">
                <div className="bg-red-500 text-white rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <Users className="h-8 w-8" />
                </div>
                <h3 className="text-2xl font-bold text-red-800 mb-3">Need Help?</h3>
                <p className="text-red-700 mb-6">
                  Get connected with donors and receive the medical assistance you need
                </p>
                <div className="space-y-3">
                  <Link href="/needy">
                    <Button size="lg" className="w-full bg-red-600 hover:bg-red-700">
                      Browse Available Help
                    </Button>
                  </Link>
                  <Link href="/auth/signup">
                    <Button size="lg" variant="outline" className="w-full border-red-600 text-red-600 hover:bg-red-50">
                      Sign Up for Help
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="mt-12">
            <p className="text-blue-100 text-lg">
              Already have an account?{' '}
              <Link href="/auth/signin" className="text-white font-semibold hover:underline">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section className="py-24 px-6 bg-gradient-to-br from-blue-50 via-white to-blue-50">
        <div className="container mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-balance tracking-tight text-gray-900">
              How सहायPath Works
            </h2>
            <p className="text-xl text-gray-600 text-pretty max-w-3xl mx-auto leading-relaxed">
              Our intelligent platform creates a seamless flow from registration to life-saving donations
            </p>
          </div>

          {/* Flowchart Design */}
          <div className="max-w-6xl mx-auto">
            {/* Step 1 */}
            <div className="flex flex-col lg:flex-row items-center justify-center mb-12">
              <div className="flex flex-col items-center text-center lg:w-80">
                <div className="bg-gradient-to-br from-blue-500 to-blue-700 text-white rounded-2xl w-20 h-20 flex items-center justify-center text-2xl font-bold mx-auto mb-6 shadow-lg transform hover:scale-105 transition-transform">
                  1
                </div>
                <div className="bg-white rounded-xl p-6 shadow-md border border-blue-100 hover:shadow-lg transition-shadow">
                  <h3 className="text-xl font-bold mb-3 text-gray-900">Register & Verify</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    Quick signup with medical verification for secure, reliable connections
                  </p>
                </div>
              </div>
              
              {/* Arrow 1 */}
              <div className="hidden lg:flex items-center mx-8">
                <div className="h-0.5 w-20 bg-gradient-to-r from-blue-300 to-green-300 relative">
                  <div className="absolute right-0 top-1/2 transform -translate-y-1/2">
                    <div className="w-0 h-0 border-l-[8px] border-l-green-400 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent"></div>
                  </div>
                </div>
              </div>
              
              {/* Mobile Arrow */}
              <div className="lg:hidden my-6">
                <div className="w-0.5 h-12 bg-gradient-to-b from-blue-300 to-green-300 mx-auto relative">
                  <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2">
                    <div className="w-0 h-0 border-t-[8px] border-t-green-400 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent"></div>
                  </div>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex flex-col items-center text-center lg:w-80">
                <div className="bg-gradient-to-br from-green-500 to-green-700 text-white rounded-2xl w-20 h-20 flex items-center justify-center text-2xl font-bold mx-auto mb-6 shadow-lg transform hover:scale-105 transition-transform">
                  2
                </div>
                <div className="bg-white rounded-xl p-6 shadow-md border border-green-100 hover:shadow-lg transition-shadow">
                  <h3 className="text-xl font-bold mb-3 text-gray-900">Smart Matching</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    AI-powered matching by blood type, location, urgency, and availability
                  </p>
                </div>
              </div>
              
              {/* Arrow 2 */}
              <div className="hidden lg:flex items-center mx-8">
                <div className="h-0.5 w-20 bg-gradient-to-r from-green-300 to-red-300 relative">
                  <div className="absolute right-0 top-1/2 transform -translate-y-1/2">
                    <div className="w-0 h-0 border-l-[8px] border-l-red-400 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent"></div>
                  </div>
                </div>
              </div>
              
              {/* Mobile Arrow */}
              <div className="lg:hidden my-6">
                <div className="w-0.5 h-12 bg-gradient-to-b from-green-300 to-red-300 mx-auto relative">
                  <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2">
                    <div className="w-0 h-0 border-t-[8px] border-t-red-400 border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent"></div>
                  </div>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex flex-col items-center text-center lg:w-80">
                <div className="bg-gradient-to-br from-red-500 to-red-700 text-white rounded-2xl w-20 h-20 flex items-center justify-center text-2xl font-bold mx-auto mb-6 shadow-lg transform hover:scale-105 transition-transform">
                  ❤️
                </div>
                <div className="bg-white rounded-xl p-6 shadow-md border border-red-100 hover:shadow-lg transition-shadow">
                  <h3 className="text-xl font-bold mb-3 text-gray-900">Save Lives</h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    Instant notifications and direct communication for life-saving donations
                  </p>
                </div>
              </div>
            </div>


          </div>
        </div>
      </section>

      <footer className="py-16 px-6 bg-gray-900 text-white">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <span className="text-xl font-bold">सहायPath</span>
              </div>
              <p className="text-gray-300 leading-relaxed">
                Connecting lives through healthcare donations across India with trust, efficiency, and compassion.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">For Users</h4>
              <ul className="space-y-3 text-gray-300">
                <li>
                  <Link href="/donors" className="hover:text-white transition-colors">
                    Become a Donor
                  </Link>
                </li>
                <li>
                  <Link href="/needy" className="hover:text-white transition-colors">
                    Request Help
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Emergency Support
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">For Organizations</h4>
              <ul className="space-y-3 text-gray-300">
                <li>
                  <Link href="/hospitals" className="hover:text-white transition-colors">
                    Hospital Portal
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    API Integration
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Partnership Program
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-4">Support</h4>
              <ul className="space-y-3 text-gray-300">
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="#" className="hover:text-white transition-colors">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-12 pt-8 text-center text-gray-400">
            <p>&copy; 2024 सहायPath. All rights reserved. Built with care for saving lives.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
