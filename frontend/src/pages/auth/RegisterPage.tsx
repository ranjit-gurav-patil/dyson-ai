import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { PublicLayout } from '../../components/layout/PublicLayout'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { SEOHead } from '../../lib/seo'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../context/I18nContext'
import { LanguageCode } from '../../i18n/translations'

export function RegisterPage() {
  const { register } = useAuth()
  const { lang, setLang } = useI18n()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    preferred_language: lang as LanguageCode,
    accept_terms: true,
    consent_wellness_data: true,
    consent_ai_memory: true,
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register(form)
      setLang(form.preferred_language)
      navigate('/onboarding')
    } catch (err: any) {
      setError(err.message || 'Could not create account.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout>
      <SEOHead
        title="Create Free Account"
        description="Start your free MindBloom AI wellness account with consent-first privacy."
        canonicalPath="/register"
        noIndex
      />
      <div className="max-w-lg mx-auto px-4 py-12 sm:py-16">
        <div className="text-center mb-6">
          <h1 className="font-display text-3xl font-medium text-[#1A352C]">Begin your MindBloom</h1>
          <p className="text-sm text-[#5B6D66] mt-1.5">Free, private, and built around your pace.</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
                {error}
              </div>
            )}
            <Input
              label="Full Name"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Aarav Joshi"
            />
            <Input
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
            <Input
              label="Password"
              type="password"
              required
              minLength={8}
              hint="Minimum 8 characters with letters and numbers."
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Create a secure password"
            />

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-[#1E2E28]">Preferred Language</label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['en', 'English'],
                  ['hi', 'हिन्दी'],
                  ['mr', 'मराठी'],
                ] as const).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setForm({ ...form, preferred_language: code })}
                    className={`rounded-2xl py-2 text-sm font-medium border transition ${
                      form.preferred_language === code
                        ? 'bg-[#2D5A4B] text-white border-[#2D5A4B]'
                        : 'bg-white border-[#2D5A4B]/15 text-[#3D524A] hover:bg-[#F2F7F4]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 rounded-2xl bg-[#F2F7F4]/70 p-4 border border-[#DCE8E2]">
              <label className="flex items-start gap-2.5 text-xs text-[#2E423B]">
                <input
                  type="checkbox"
                  checked={form.accept_terms}
                  onChange={(e) => setForm({ ...form, accept_terms: e.target.checked })}
                  className="mt-0.5 accent-[#2D5A4B]"
                />
                <span>
                  I accept the <Link to="/terms" className="underline">Terms</Link>,{' '}
                  <Link to="/privacy" className="underline">Privacy Policy</Link>, and understand MindBloom AI is not a replacement for professional mental-health care.
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-[#2E423B]">
                <input
                  type="checkbox"
                  checked={form.consent_wellness_data}
                  onChange={(e) => setForm({ ...form, consent_wellness_data: e.target.checked })}
                  className="mt-0.5 accent-[#2D5A4B]"
                />
                <span>I consent to store my mood, sleep, and journal entries privately for insights.</span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-[#2E423B]">
                <input
                  type="checkbox"
                  checked={form.consent_ai_memory}
                  onChange={(e) => setForm({ ...form, consent_ai_memory: e.target.checked })}
                  className="mt-0.5 accent-[#2D5A4B]"
                />
                <span>Allow AI Companion to remember only memories I explicitly approve.</span>
              </label>
            </div>

            <Button type="submit" loading={loading} className="w-full" size="lg">
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-[#5B6D66]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#2D5A4B] hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </PublicLayout>
  )
}
