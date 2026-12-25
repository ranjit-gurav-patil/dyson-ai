import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { I18nProvider } from './context/I18nContext'

import { LandingPage } from './pages/public/LandingPage'
import { DisclaimerPage, PrivacyPage, TermsPage } from './pages/public/LegalPages'
import { ContactPage } from './pages/public/ContactPage'

import { LoginPage } from './pages/auth/LoginPage'
import { RegisterPage } from './pages/auth/RegisterPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'

import { OnboardingPage } from './pages/app/OnboardingPage'
import { DashboardPage } from './pages/app/DashboardPage'
import { CompanionPage } from './pages/app/CompanionPage'
import { JourneyPage } from './pages/app/JourneyPage'
import { JournalPage } from './pages/app/JournalPage'
import { ActivitiesPage } from './pages/app/ActivitiesPage'
import { InsightsPage } from './pages/app/InsightsPage'
import { DevicesPage } from './pages/app/DevicesPage'
import { MentorsPage } from './pages/app/MentorsPage'
import { SettingsPage } from './pages/app/SettingsPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen bg-bloom-aura flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="h-10 w-10 mx-auto rounded-full border-3 border-[#2D5A4B] border-t-transparent animate-spin" />
          <p className="text-sm text-[#5B6D66]">Preparing your calm space…</p>
        </div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Indexable SEO Pages */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/disclaimer" element={<DisclaimerPage />} />
            <Route path="/contact" element={<ContactPage />} />

            {/* Auth (noindex) */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Protected App (noindex) */}
            <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />
            <Route path="/app/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/app/companion" element={<ProtectedRoute><CompanionPage /></ProtectedRoute>} />
            <Route path="/app/journey" element={<ProtectedRoute><JourneyPage /></ProtectedRoute>} />
            <Route path="/app/journal" element={<ProtectedRoute><JournalPage /></ProtectedRoute>} />
            <Route path="/app/activities" element={<ProtectedRoute><ActivitiesPage /></ProtectedRoute>} />
            <Route path="/app/insights" element={<ProtectedRoute><InsightsPage /></ProtectedRoute>} />
            <Route path="/app/devices" element={<ProtectedRoute><DevicesPage /></ProtectedRoute>} />
            <Route path="/app/mentors" element={<ProtectedRoute><MentorsPage /></ProtectedRoute>} />
            <Route path="/app/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  )
}
