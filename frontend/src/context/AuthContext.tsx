import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiRequest, getStoredToken, setStoredToken } from '../lib/api'
import { LanguageCode } from '../i18n/translations'

export interface UserProfile {
  id: string
  full_name: string
  email: string
  role: string
  preferred_language: LanguageCode
  timezone?: string
  bio?: string
  onboarding_completed: boolean
  consent_wellness_data: boolean
  consent_ai_memory: boolean
  emergency_contact_name?: string
  emergency_contact_phone?: string
  created_at?: string
}

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  login: (email: string, password: string) => Promise<UserProfile>
  register: (payload: {
    full_name: string
    email: string
    password: string
    preferred_language: LanguageCode
    accept_terms: boolean
    consent_wellness_data: boolean
    consent_ai_memory: boolean
  }) => Promise<UserProfile>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  setUser: (user: UserProfile | null) => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setLoading(false)
      return
    }
    try {
      const data = await apiRequest<{ user: UserProfile }>('/api/auth/me')
      setUser(data.user)
    } catch {
      setStoredToken(null)
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
    const handleUnauth = () => setUser(null)
    window.addEventListener('mindbloom:unauthorized', handleUnauth)
    return () => window.removeEventListener('mindbloom:unauthorized', handleUnauth)
  }, [refreshUser])

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ access_token: string; user: UserProfile }>(
      '/api/auth/login',
      { method: 'POST', auth: false, body: { email, password } }
    )
    setStoredToken(data.access_token)
    setUser(data.user)
    return data.user
  }

  const register = async (payload: {
    full_name: string
    email: string
    password: string
    preferred_language: LanguageCode
    accept_terms: boolean
    consent_wellness_data: boolean
    consent_ai_memory: boolean
  }) => {
    const data = await apiRequest<{ access_token: string; user: UserProfile }>(
      '/api/auth/register',
      { method: 'POST', auth: false, body: payload }
    )
    setStoredToken(data.access_token)
    setUser(data.user)
    return data.user
  }

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } catch {
      // proceed clearing local state
    }
    setStoredToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
