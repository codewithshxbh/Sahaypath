"use client"

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { api, authUtils, User, DonorProfile, HospitalProfile } from '@/lib/api'
import { useRouter } from 'next/navigation'

interface AuthContextType {
  user: User | null
  profile: DonorProfile | HospitalProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  error: string | null
  clearError: () => void
  login: (email: string, password: string, role: string) => Promise<{ success: boolean; error?: string }>
  register: (userData: any) => Promise<void>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<DonorProfile | HospitalProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const isAuthenticated = !!user

  // Initialize auth state on mount
  useEffect(() => {
    initializeAuth()
  }, [])

  // Periodic token validation (every 10 minutes)
  useEffect(() => {
    if (!user) return

    const validateToken = async () => {
      try {
        const verifiedUser = await api.verifyToken()
        if (!verifiedUser) {
          // Token is invalid, log out user
          await logout()
        }
      } catch (error) {
        console.error('Token validation failed:', error)
        await logout()
      }
    }

    const interval = setInterval(validateToken, 10 * 60 * 1000) // 10 minutes
    return () => clearInterval(interval)
  }, [user])

  const initializeAuth = async () => {
    try {
      setError(null)
      if (authUtils.isAuthenticated()) {
        // Check for legacy token with old user types
        const storedUser = authUtils.getCurrentUser()
        if (storedUser && (storedUser.role === 'donor' || storedUser.role === 'recipient')) {
          console.log('🔄 Detected legacy token with old user type, logging out for re-authentication')
          await logout()
          setError('Please log in again to continue with the updated system')
          return
        }

        // Verify token with server to ensure it's still valid
        const verifiedUser = await api.verifyToken()
        if (verifiedUser) {
          // Get stored user data to preserve missing fields
          
          // Map backend user format to frontend format
          const user: User = {
            id: verifiedUser.id,
            email: verifiedUser.email,
            name: verifiedUser.name || storedUser?.name || verifiedUser.email.split('@')[0],
            role: (verifiedUser as any).user_type as 'user' | 'hospital' | 'admin',
            created_at: verifiedUser.created_at || storedUser?.created_at || new Date().toISOString(),
            phone: verifiedUser.phone || storedUser?.phone
          }
          
          setUser(user)
          // Update localStorage with verified user data
          if (typeof window !== 'undefined') {
            localStorage.setItem('user_data', JSON.stringify(user))
          }
          await loadUserProfile(user.role)
        } else {
          // Token is invalid, clear auth state
          api.clearAuth()
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to initialize authentication'
      console.error('Auth initialization error:', errorMessage)
      api.clearAuth()
    } finally {
      setIsLoading(false)
    }
  }

  const loadUserProfile = async (role: string) => {
    try {
      let profileData
      if (role === 'user') {
        profileData = await api.getDonorProfile()
      } else if (role === 'hospital') {
        profileData = await api.getHospitalProfile()
      }
      setProfile(profileData || null)
    } catch (error) {
      console.error('Failed to load profile:', error)
    }
  }

  const login = async (email: string, password: string, role: string): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true)
      setError(null)
      
      // Safely call API with additional error protection
      let response
      try {
        response = await api.login(email, password, role)
      } catch (apiError) {
        const errorMessage = apiError instanceof Error ? apiError.message : 'Login failed'

        setError(errorMessage)
        return { success: false, error: errorMessage }
      }
      
      setUser(response.user)
      
      if (response.profile) {
        setProfile(response.profile)
      } else {
        try {
          await loadUserProfile(response.user.role)
        } catch (profileError) {
          // Don't fail login if profile fails
        }
      }

      // Redirect based on user role
      try {
        const redirectPath = authUtils.redirectBasedOnRole(response.user.role)
        router.push(redirectPath)
        } catch (redirectError) {
          // Don't fail login if redirect fails
        }      return { success: true }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed'
      setError(errorMessage)
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (userData: any) => {
    try {
      setIsLoading(true)
      const response = await api.register(userData)
      setUser(response.user)
      
      if (response.profile) {
        setProfile(response.profile)
      }

      // Redirect based on user role
      const redirectPath = authUtils.redirectBasedOnRole(response.user.role)
      router.push(redirectPath)
    } catch (error) {
      console.error('Registration failed:', error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      await api.logout()
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setUser(null)
      setProfile(null)
      router.push('/auth/signin')
    }
  }

  const refreshProfile = async () => {
    if (user) {
      await loadUserProfile(user.role)
    }
  }

  const clearError = () => {
    setError(null)
  }

  const value: AuthContextType = {
    user,
    profile,
    isLoading,
    isAuthenticated,
    error,
    clearError,
    login,
    register,
    logout,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Higher-order component for protected routes
export const withAuth = <P extends object>(
  Component: React.ComponentType<P>,
  requiredRoles?: string[]
) => {
  return function AuthenticatedComponent(props: P) {
    const { user, isLoading } = useAuth()
    const router = useRouter()

    useEffect(() => {
      if (!isLoading) {
        if (!user) {
          router.push('/auth/signin')
          return
        }

        if (requiredRoles && !requiredRoles.includes(user.role)) {
          router.push('/dashboard') // Redirect to default dashboard
          return
        }
      }
    }, [user, isLoading, router])

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        </div>
      )
    }

    if (!user) {
      return null // Will redirect in useEffect
    }

    if (requiredRoles && !requiredRoles.includes(user.role)) {
      return null // Will redirect in useEffect
    }

    return <Component {...props} />
  }
}