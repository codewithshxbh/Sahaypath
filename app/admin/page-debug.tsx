"use client"

import { useAuth } from "@/lib/auth-context"
import { useEffect, useState } from "react"

export default function AdminDashboard() {
  const { user, loading } = useAuth()
  const [debugInfo, setDebugInfo] = useState<any>({})

  useEffect(() => {
    // Get debug information about authentication
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
    const userData = typeof window !== 'undefined' ? localStorage.getItem('user_data') : null
    const parsedUserData = userData ? JSON.parse(userData) : null

    setDebugInfo({
      hasToken: !!token,
      tokenLength: token?.length || 0,
      hasUserData: !!userData,
      parsedUserData: parsedUserData,
      windowUndefined: typeof window === 'undefined'
    })
  }, [])
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>
      
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Auth Debug Test</h2>
        <div className="space-y-2">
          <p><strong>Loading:</strong> {loading ? "true" : "false"}</p>
          <p><strong>User:</strong> {user ? "exists" : "null"}</p>
          <p><strong>User Email:</strong> {user?.email || "not available"}</p>
          <p><strong>User Role:</strong> {user?.role || "not available"}</p>
          
          <div className="mt-4 p-3 bg-gray-100 rounded">
            <h4 className="font-semibold mb-2">Debug Information:</h4>
            <p><strong>Has Token:</strong> {debugInfo.hasToken ? "Yes" : "No"}</p>
            <p><strong>Token Length:</strong> {debugInfo.tokenLength}</p>
            <p><strong>Has User Data:</strong> {debugInfo.hasUserData ? "Yes" : "No"}</p>
            <p><strong>Stored User:</strong> {debugInfo.parsedUserData ? JSON.stringify(debugInfo.parsedUserData, null, 2) : "None"}</p>
          </div>
        </div>
        
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-semibold text-blue-900 mb-2">Auth Status Debug</h3>
          <p className="text-blue-800">
            This will help us identify if the useAuth hook is causing the loading issue.
          </p>
        </div>
      </div>
    </div>
  )
}