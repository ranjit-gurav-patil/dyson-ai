import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PublicLayout } from '../../components/layout/PublicLayout'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { SEOHead } from '../../lib/seo'
import { useAuth } from '../../context/AuthContext'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(email, password)
      navigate(user.onboarding_completed ? '/app/dashboard' : '/onboarding')
    } catch (err: any) {
      setError(err.message || 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout>
      <SEOHead
        title="Sign In"
        description="Sign in to your private MindBloom AI wellness space."
        canonicalPath="/login"
        noIndex
      />
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="text-center mb-6">
          <h1 className="font-display text-3xl font-medium text-[#1A352C]">Welcome back</h1>
          <p className="text-sm text-[#5B6D66] mt-1.5">Your calm space is right where you left it.</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
            )}
            <Input
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Input
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-medium text-[#2D5A4B] hover:underline">
                Forgot password?
              </Link>
            </div>
            <Button type="submit" loading={loading} className="w-full" size="lg">
              Sign In <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-[#5B6D66]">
            New to MindBloom?{' '}
            <Link to="/register" className="font-semibold text-[#2D5A4B] hover:underline">
              Create a free account
            </Link>
          </p>
        </Card>
      </div>
    </PublicLayout>
  )
}
