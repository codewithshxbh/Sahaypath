"use client"

import { useAuth } from "@/lib/auth-context"

export default function AdminTest() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen p-8">
      <h1 className="text-2xl font-bold">Admin Page Test</h1>
      <div className="mt-4">
        <p><strong>User:</strong> {user?.name || user?.email || 'Not logged in'}</p>
        <p><strong>Email:</strong> {user?.email || 'No email'}</p>
        <p><strong>Role:</strong> {user?.role || 'No role'}</p>
        <p><strong>User Type:</strong> {user?.userType || 'No user type'}</p>
      </div>
      <div className="mt-4">
        <p>If you can see this page, the admin route is working!</p>
      </div>
    </div>
  )
}