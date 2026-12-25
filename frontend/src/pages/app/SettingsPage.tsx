import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input, Textarea } from '../../components/ui/Input'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'
import { useAuth, UserProfile } from '../../context/AuthContext'
import { useI18n } from '../../context/I18nContext'
import { LanguageCode } from '../../i18n/translations'

export function SettingsPage() {
  const { user, setUser, logout } = useAuth()
  const { setLang } = useI18n()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    preferred_language: (user?.preferred_language || 'en') as LanguageCode,
    bio: user?.bio || '',
    consent_wellness_data: Boolean(user?.consent_wellness_data),
    consent_ai_memory: Boolean(user?.consent_ai_memory),
    emergency_contact_name: user?.emergency_contact_name || '',
    emergency_contact_phone: user?.emergency_contact_phone || '',
  })
  const [reminders, setReminders] = useState<any[]>([])
  const [newRem, setNewRem] = useState({ title: '', time: '09:00', category: 'mood_checkin' })
  const [savedMsg, setSavedMsg] = useState('')
  const [saving, setSaving] = useState(false)

  const loadReminders = async () => {
    const res = await apiRequest('/api/notifications')
    setReminders(res.reminders || [])
  }

  useEffect(() => {
    loadReminders()
  }, [])

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSavedMsg('')
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/me', {
        method: 'PATCH',
        body: form,
      })
      setUser(res.user)
      setLang(form.preferred_language)
      setSavedMsg('Settings saved!')
      setTimeout(() => setSavedMsg(''), 3000)
    } finally {
      setSaving(false)
    }
  }

  const addReminder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newRem.title.trim()) return
    await apiRequest('/api/notifications/reminders', { method: 'POST', body: newRem })
    setNewRem({ title: '', time: '09:00', category: 'mood_checkin' })
    loadReminders()
  }

  const toggleReminder = async (r: any) => {
    await apiRequest(`/api/notifications/reminders/${r.id}`, {
      method: 'PATCH',
      body: { enabled: !r.enabled },
    })
    loadReminders()
  }

  const deleteReminder = async (id: string) => {
    await apiRequest(`/api/notifications/reminders/${id}`, { method: 'DELETE' })
    loadReminders()
  }

  const handleDeleteAccount = async () => {
    if (!window.confirm('Permanently delete your account and all wellness data? This cannot be undone.')) return
    await apiRequest('/api/auth/me', { method: 'DELETE' })
    await logout()
    navigate('/')
  }

  return (
    <AppLayout>
      <SEOHead
        title="Profile & Settings"
        description="Manage your MindBloom AI profile, language, privacy consent, reminders, and emergency contacts."
        canonicalPath="/app/settings"
        noIndex
      />
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#1A352C]">Profile & Settings</h1>
          <p className="text-sm text-[#5B6D66] mt-1">Manage your preferences, data consent, and daily reminders.</p>
        </div>

        <Card>
          <form onSubmit={saveProfile} className="space-y-5">
            <h2 className="font-display text-xl text-[#1A352C]">Personal Preferences</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-[#1E2E28]">Language</label>
                <select
                  value={form.preferred_language}
                  onChange={(e) => setForm({ ...form, preferred_language: e.target.value as LanguageCode })}
                  className="w-full rounded-2xl border border-[#2D5A4B]/15 bg-white px-4 py-2.5 text-sm"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                  <option value="mr">मराठी (Marathi)</option>
                </select>
              </div>
            </div>
            <Textarea label="Personal Note / Bio" rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />

            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Trusted Contact Name (optional)" value={form.emergency_contact_name} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} placeholder="Family member or close friend" />
              <Input label="Trusted Contact Phone (optional)" value={form.emergency_contact_phone} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} placeholder="+91 ..." />
            </div>

            <div className="rounded-2xl bg-[#F2F7F4] border border-[#DCE8E2] p-4 space-y-2.5 text-sm">
              <p className="font-semibold text-[#1A352C] flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#2D5A4B]" /> Privacy & Consent Controls
              </p>
              <label className="flex items-start gap-2.5 text-xs text-[#2E423B]">
                <input type="checkbox" checked={form.consent_wellness_data} onChange={(e) => setForm({ ...form, consent_wellness_data: e.target.checked })} className="mt-0.5 accent-[#2D5A4B]" />
                <span>Consent to process my wellness check-ins and generate non-diagnostic insight graphs.</span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-[#2E423B]">
                <input type="checkbox" checked={form.consent_ai_memory} onChange={(e) => setForm({ ...form, consent_ai_memory: e.target.checked })} className="mt-0.5 accent-[#2D5A4B]" />
                <span>Allow AI Companion to use only memories I explicitly approve.</span>
              </label>
            </div>

            <div className="flex items-center gap-3">
              <Button type="submit" loading={saving}><Save className="h-4 w-4" /> Save Changes</Button>
              {savedMsg && <span className="text-xs font-medium text-[#2D5A4B]">{savedMsg}</span>}
            </div>
          </form>
        </Card>

        {/* Daily Reminders */}
        <Card className="space-y-4">
          <h2 className="font-display text-xl text-[#1A352C] flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#2D5A4B]" /> Daily Reminders
          </h2>
          <form onSubmit={addReminder} className="grid sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-6">
              <Input label="Reminder Title" value={newRem.title} onChange={(e) => setNewRem({ ...newRem, title: e.target.value })} placeholder="Morning gratitude check-in" />
            </div>
            <div className="sm:col-span-3">
              <Input label="Time" type="time" value={newRem.time} onChange={(e) => setNewRem({ ...newRem, time: e.target.value })} />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" className="w-full"><Plus className="h-4 w-4" /> Add</Button>
            </div>
          </form>
          <div className="space-y-2">
            {reminders.map((r) => (
              <div key={r.id} className="rounded-2xl bg-[#FAF8F4] border border-[#2D5A4B]/10 px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#1A352C]">{r.title}</p>
                  <p className="text-xs text-[#5B6D66]">{r.time} daily</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReminder(r)}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${r.enabled ? 'bg-[#DCE8E2] text-[#1A352C]' : 'bg-stone-200 text-stone-600'}`}
                  >
                    {r.enabled ? 'On' : 'Off'}
                  </button>
                  <button type="button" onClick={() => deleteReminder(r.id)} className="text-stone-400 hover:text-rose-600 p-1">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Danger Zone */}
        <Card className="border-rose-200 bg-rose-50/50 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg text-rose-950">Delete Account & All Data</h2>
            <p className="text-xs text-rose-900/80">Permanently removes your journals, conversations, memories, and profile.</p>
          </div>
          <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
            Delete Permanently
          </Button>
        </Card>
      </div>
    </AppLayout>
  )
}
