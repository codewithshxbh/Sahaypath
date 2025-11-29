"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "@/components/ui/use-toast"
import { Loader2 } from "lucide-react"

export default function TestPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const testToast = () => {
    toast({
      title: "Test Toast",
      description: "This is a test toast notification",
      variant: "default",
    })
  }

  const testErrorToast = () => {
    toast({
      title: "Error Toast",
      description: "This is an error toast notification",
      variant: "destructive",
    })
  }

  const testAPI = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('http://localhost:5000/api/health')
      const data = await response.json()
      
      toast({
        title: "API Test Success",
        description: `Backend responded: ${data.message || 'Connected'}`,
        variant: "default",
      })
      console.log('API Response:', data)
    } catch (error) {
      toast({
        title: "API Test Failed",
        description: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      })
      console.error('API Error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const testLogin = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })
      
      const data = await response.json()
      
      if (data.success) {
        toast({
          title: "Login Test Success",
          description: `Welcome: ${data.data.email}`,
          variant: "default",
        })
      } else {
        toast({
          title: "Login Test Failed",
          description: data.message,
          variant: "destructive",
        })
      }
      
      console.log('Login Response:', data)
    } catch (error) {
      toast({
        title: "Login Test Error",
        description: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive",
      })
      console.error('Login Error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>सहायPath Debug Page</CardTitle>
            <CardDescription>Test toast notifications and API endpoints</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {/* Toast Tests */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Toast Tests</h3>
              <div className="flex gap-3">
                <Button onClick={testToast} variant="outline">
                  Test Success Toast
                </Button>
                <Button onClick={testErrorToast} variant="destructive">
                  Test Error Toast
                </Button>
              </div>
            </div>

            {/* API Test */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">API Health Test</h3>
              <Button onClick={testAPI} disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing...
                  </>
                ) : (
                  "Test Backend Connection"
                )}
              </Button>
            </div>

            {/* Login Test */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Login Test</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="test-email">Email</Label>
                  <Input
                    id="test-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="test@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="test-password">Password</Label>
                  <Input
                    id="test-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="password"
                  />
                </div>
              </div>
              <Button onClick={testLogin} disabled={isLoading || !email || !password}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing...
                  </>
                ) : (
                  "Test Login"
                )}
              </Button>
            </div>

            {/* Instructions */}
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-semibold mb-2">How to test:</h4>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>First test the toast notifications to ensure they appear</li>
                <li>Test the backend connection to verify API is working</li>
                <li>Use signup page to create a test user first</li>
                <li>Then test login with the created credentials</li>
              </ol>
            </div>

          </CardContent>
        </Card>
      </div>
    </div>
  )
}