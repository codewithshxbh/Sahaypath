"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { Search, LogOut, User, Menu, X } from "lucide-react"
import { useAuth } from "@/lib/auth-context"
import { useState } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const handleLogout = async () => {
    await logout()
    setIsMobileMenuOpen(false)
  }

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
  }

  return (
    <header className="bg-blue-900 text-white sticky top-0 z-50">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Link href={isAuthenticated ? "/" : "/"}>
              <span className="text-xl font-bold text-white tracking-tight cursor-pointer">सहायPath</span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {user?.role !== 'hospital' && (
            <nav className="hidden md:flex items-center space-x-8">
              <Link href="/donors" className="text-white/90 hover:text-white transition-colors font-medium">
                Donors
              </Link>
              <Link href="/needy" className="text-white/90 hover:text-white transition-colors font-medium">
                Requests
              </Link>
            </nav>
            )}

            {/* Mobile menu button */}
            <button
              onClick={toggleMobileMenu}
              className="md:hidden p-2 rounded-md text-white hover:bg-white/10 transition-colors"
              aria-label="Toggle mobile menu"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
            <div className="relative hidden lg:block">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="search"
                placeholder="Search donors, requests, hospitals..."
                className="pl-10 pr-4 py-2 w-80 bg-white text-gray-900 border-0 rounded-full"
              />
            </div>

            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-full flex items-center justify-center font-semibold text-sm transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2 focus:ring-offset-blue-900">
                    {user?.name ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'U'}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard">Dashboard</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/profile">Profile Settings</Link>
                  </DropdownMenuItem>
                  {user?.email === "admin@sahaypath.com" && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="text-purple-600 font-medium">Admin Panel</Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Link href="/auth/signin">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white hover:text-white hover:bg-white/10 font-medium"
                  >
                    Sign In
                  </Button>
                </Link>
                <Link href="/auth/signup">
                  <Button
                    size="sm"
                    className="bg-orange-500 hover:bg-orange-600 text-white font-medium px-6 rounded-lg"
                  >
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-blue-900 border-t border-blue-800 shadow-lg z-40">
            <div className="px-2 pt-2 pb-3 space-y-1">
              <Link
                href={isAuthenticated ? "/dashboard" : "/"}
                className="block px-3 py-2 text-white/90 hover:text-white hover:bg-white/10 rounded-md transition-colors font-medium"
                onClick={closeMobileMenu}
              >
                {isAuthenticated ? "Dashboard" : "Home"}
              </Link>
              {user?.role !== 'hospital' && (
              <>
              <Link
                href="/donors"
                className="block px-3 py-2 text-white/90 hover:text-white hover:bg-white/10 rounded-md transition-colors font-medium"
                onClick={closeMobileMenu}
              >
                Donors
              </Link>
              <Link
                href="/needy"
                className="block px-3 py-2 text-white/90 hover:text-white hover:bg-white/10 rounded-md transition-colors font-medium"
                onClick={closeMobileMenu}
              >
                Requests
              </Link>
              </>
              )}
              
              {/* Mobile search */}
              <div className="px-3 py-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="search"
                    placeholder="Search..."
                    className="pl-10 pr-4 py-2 w-full bg-white text-gray-900 border-0 rounded-full"
                  />
                </div>
              </div>

              {/* Mobile auth buttons */}
              {!isAuthenticated && (
                <div className="px-3 py-2 space-y-2">
                  <Link href="/auth/signin" onClick={closeMobileMenu}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-white hover:text-white hover:bg-white/10 font-medium justify-start"
                    >
                      Sign In
                    </Button>
                  </Link>
                  <Link href="/auth/signup" onClick={closeMobileMenu}>
                    <Button
                      size="sm"
                      className="w-full bg-orange-500 hover:bg-orange-600 text-white font-medium justify-start"
                    >
                      Get Started
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
