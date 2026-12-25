import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, KeyRound } from 'lucide-react'
import { PublicLayout } from '../../components/layout/PublicLayout'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'

export function ForgotPasswordPage() {
  const [params] = useSearchParams()
  const initialToken = params.get('token') || ''

  const [mode, setMode] = useState<'request' | 'reset'>(initialToken ? 'reset' : 'request')
  const [email, setEmail] = useState('')
  const [token, setToken] = useState(initialToken)
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [devToken, setDevToken] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const requestReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setLoading(true)
    try {
      const res = await apiRequest<{ message: string; dev_reset_token?: string }>(
        '/api/auth/forgot-password',
        { method: 'POST', auth: false, body: { email } }
      )
      setMessage(res.message)
      if (res.dev_reset_token) {
        setDevToken(res.dev_reset_token)
        setToken(res.dev_reset_token)
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const performReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        auth: false,
        body: { token, new_password: newPassword },
      })
      setMessage(res.message)
      setDone(true)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout>
      <SEOHead
        title="Forgot Password"
        description="Reset your MindBloom AI account password securely."
        canonicalPath="/forgot-password"
        noIndex
      />
      <div className="max-w-md mx-auto px-4 py-14">
        <div className="text-center mb-6 space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCE8E2] text-[#2D5A4B]">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="font-display text-3xl font-medium text-[#1A352C]">Reset password</h1>
          <p className="text-sm text-[#5B6D66]">We'll help you get back into your account safely.</p>
        </div>

        <Card>
          {done ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle2 className="h-11 w-11 text-[#2D5A4B] mx-auto" />
              <p className="font-medium text-[#1A352C]">{message}</p>
              <Link to="/login">
                <Button>Return to Sign In</Button>
              </Link>
            </div>
          ) : mode === 'request' ? (
            <form onSubmit={requestReset} className="space-y-4">
              {error && <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
              {message && <div className="rounded-2xl bg-[#F2F7F4] border border-[#DCE8E2] px-4 py-3 text-sm text-[#1A352C]">{message}</div>}
              {devToken && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 space-y-1.5">
                  <p className="font-semibold">Local Dev Mode (SMTP not configured)</p>
                  <p className="break-all font-mono">Reset token: {devToken}</p>
                  <button
                    type="button"
                    onClick={() => setMode('reset')}
                    className="underline font-semibold text-[#2D5A4B]"
                  >
                    Continue to set new password →
                  </button>
                </div>
              )}
              <Input
                label="Account Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <Button type="submit" loading={loading} className="w-full">
                Send Reset Link
              </Button>
              <button
                type="button"
                onClick={() => setMode('reset')}
                className="w-full text-center text-xs text-[#2D5A4B] hover:underline"
              >
                Already have a reset token?
              </button>
            </form>
          ) : (
            <form onSubmit={performReset} className="space-y-4">
              {error && <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-800">{error}</div>}
              <Input
                label="Reset Token"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
              />
              <Input
                label="New Password"
                type="password"
                required
                minLength={8}
                hint="Minimum 8 characters with letters and numbers."
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <Button type="submit" loading={loading} className="w-full">
                Update Password
              </Button>
              <button
                type="button"
                onClick={() => setMode('request')}
                className="w-full text-center text-xs text-[#5B6D66] hover:underline"
              >
                ← Back to email request
              </button>
            </form>
          )}
        </Card>
      </div>
    </PublicLayout>
  )
}
