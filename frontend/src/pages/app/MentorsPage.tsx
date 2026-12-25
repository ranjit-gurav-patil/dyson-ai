import React, { useEffect, useState } from 'react'
import { CheckCircle2, Globe, Search, Send, UserPlus, X } from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input, Textarea } from '../../components/ui/Input'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'

export function MentorsPage() {
  const [mentors, setMentors] = useState<any[]>([])
  const [requests, setRequests] = useState<{ sent: any[]; incoming: any[] }>({ sent: [], incoming: [] })
  const [search, setSearch] = useState('')
  const [selectedMentor, setSelectedMentor] = useState<any | null>(null)
  const [reqForm, setReqForm] = useState({ topic: '', message: '', preferred_time: 'Evenings IST' })
  const [showRegister, setShowRegister] = useState(false)
  const [mentorForm, setMentorForm] = useState({
    display_name: '',
    headline: '',
    bio: '',
    specialties: 'Stress Management, Mindfulness',
    languages: 'English, Marathi, Hindi',
    experience_years: 2,
    availability: 'Weekends · 5 PM – 8 PM IST',
    credentials: '',
  })
  const [feedback, setFeedback] = useState('')

  const load = async () => {
    const q = search ? `?search=${encodeURIComponent(search)}` : ''
    const [mRes, rRes] = await Promise.all([
      apiRequest(`/api/mentors${q}`),
      apiRequest('/api/mentors/requests'),
    ])
    setMentors(mRes.mentors || [])
    setRequests({ sent: rRes.sent || [], incoming: rRes.incoming || [] })
  }

  useEffect(() => {
    load()
  }, [search])

  const sendRequest = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMentor) return
    await apiRequest('/api/mentors/requests', {
      method: 'POST',
      body: { mentor_id: selectedMentor.id, ...reqForm },
    })
    setSelectedMentor(null)
    setReqForm({ topic: '', message: '', preferred_time: 'Evenings IST' })
    setFeedback('Mentoring request sent!')
    load()
    setTimeout(() => setFeedback(''), 3000)
  }

  const registerMentor = async (e: React.FormEvent) => {
    e.preventDefault()
    await apiRequest('/api/mentors/register', {
      method: 'POST',
      body: {
        ...mentorForm,
        specialties: mentorForm.specialties.split(',').map((s) => s.trim()).filter(Boolean),
        languages: mentorForm.languages.split(',').map((s) => s.trim()).filter(Boolean),
        experience_years: Number(mentorForm.experience_years),
        is_peer_mentor: true,
      },
    })
    setShowRegister(false)
    setFeedback('Your mentor profile is now live in the directory!')
    load()
  }

  return (
    <AppLayout>
      <SEOHead
        title="Mentor Directory"
        description="Connect with supportive peer mentors across stress, mindfulness, sleep, and personal growth."
        canonicalPath="/app/mentors"
        noIndex
      />
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-medium text-[#1A352C]">Mentor Directory</h1>
            <p className="text-sm text-[#5B6D66] mt-1">
              Supportive human peer mentors (non-clinical guidance). You can also register as a mentor.
            </p>
          </div>
          <Button variant="outline" onClick={() => setShowRegister((v) => !v)}>
            <UserPlus className="h-4 w-4" /> Become a Mentor
          </Button>
        </div>

        {feedback && (
          <div className="rounded-2xl bg-[#F2F7F4] border border-[#BAD3C7] px-4 py-3 text-sm text-[#1A352C] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#2D5A4B]" /> {feedback}
          </div>
        )}

        {showRegister && (
          <Card className="bg-[#F2F7F4]/80 border-[#BAD3C7] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl text-[#1A352C]">Register Your Mentor Profile</h2>
              <button type="button" onClick={() => setShowRegister(false)}><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={registerMentor} className="grid sm:grid-cols-2 gap-4">
              <Input label="Display Name" required value={mentorForm.display_name} onChange={(e) => setMentorForm({ ...mentorForm, display_name: e.target.value })} />
              <Input label="Headline" required value={mentorForm.headline} onChange={(e) => setMentorForm({ ...mentorForm, headline: e.target.value })} placeholder="Mindfulness & Focus Peer Mentor" />
              <Input label="Specialties (comma-separated)" required value={mentorForm.specialties} onChange={(e) => setMentorForm({ ...mentorForm, specialties: e.target.value })} />
              <Input label="Languages (comma-separated)" required value={mentorForm.languages} onChange={(e) => setMentorForm({ ...mentorForm, languages: e.target.value })} />
              <Input label="Years Experience" type="number" min="0" value={mentorForm.experience_years} onChange={(e) => setMentorForm({ ...mentorForm, experience_years: Number(e.target.value) })} />
              <Input label="Availability" required value={mentorForm.availability} onChange={(e) => setMentorForm({ ...mentorForm, availability: e.target.value })} />
              <div className="sm:col-span-2">
                <Textarea label="Short Bio" required rows={3} value={mentorForm.bio} onChange={(e) => setMentorForm({ ...mentorForm, bio: e.target.value })} placeholder="Share how you support peers..." />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit">Publish Mentor Profile</Button>
              </div>
            </form>
          </Card>
        )}

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#6B7D76] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, stress, sleep, Marathi..."
            className="w-full rounded-full border border-[#2D5A4B]/15 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#2D5A4B]"
          />
        </div>

        {/* Mentor Cards */}
        <div className="grid md:grid-cols-2 gap-5">
          {mentors.map((m) => (
            <Card key={m.id} className="space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="h-14 w-14 rounded-2xl bg-[#2D5A4B] text-white font-display text-lg flex items-center justify-center shrink-0">
                  {m.avatar_initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-display text-xl text-[#1A352C]">{m.display_name}</h2>
                    {m.verified && <Badge tone="sage">Verified Peer</Badge>}
                  </div>
                  <p className="text-xs font-medium text-[#4C826E]">{m.headline}</p>
                  <p className="text-xs text-[#6B7D76] mt-0.5">{m.experience_years} yrs · {m.availability}</p>
                </div>
              </div>
              <p className="text-sm text-[#394D45] leading-relaxed">{m.bio}</p>
              <div className="flex flex-wrap gap-1.5">
                {(m.specialties || []).map((s: string) => <Badge key={s} tone="neutral">{s}</Badge>)}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#2D5A4B]/8">
                <span className="inline-flex items-center gap-1 text-xs text-[#5B6D66]">
                  <Globe className="h-3.5 w-3.5" /> {(m.languages || []).join(', ')}
                </span>
                <Button size="sm" onClick={() => setSelectedMentor(m)}>
                  Request Mentoring
                </Button>
              </div>
            </Card>
          ))}
        </div>

        {/* Request modal */}
        {selectedMentor && (
          <div className="fixed inset-0 z-50 bg-[#1A352C]/40 backdrop-blur-sm flex items-center justify-center p-4">
            <Card className="max-w-md w-full space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-[#1A352C]">Request {selectedMentor.display_name}</h2>
                <button type="button" onClick={() => setSelectedMentor(null)}><X className="h-4 w-4" /></button>
              </div>
              <form onSubmit={sendRequest} className="space-y-3">
                <Input label="Topic" required value={reqForm.topic} onChange={(e) => setReqForm({ ...reqForm, topic: e.target.value })} placeholder="Exam stress & overthinking" />
                <Input label="Preferred Time" value={reqForm.preferred_time} onChange={(e) => setReqForm({ ...reqForm, preferred_time: e.target.value })} />
                <Textarea label="Your Note" required rows={4} value={reqForm.message} onChange={(e) => setReqForm({ ...reqForm, message: e.target.value })} placeholder="Share briefly what you'd like support with..." />
                <Button type="submit" className="w-full"><Send className="h-4 w-4" /> Send Request</Button>
              </form>
            </Card>
          </div>
        )}

        {/* My Requests */}
        {requests.sent.length > 0 && (
          <Card className="space-y-3">
            <h2 className="font-display text-xl text-[#1A352C]">Your Mentoring Requests</h2>
            <div className="space-y-2">
              {requests.sent.map((r) => (
                <div key={r.id} className="rounded-2xl bg-[#FAF8F4] border border-[#2D5A4B]/10 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#1A352C]">{r.mentor_name} — {r.topic}</p>
                    <p className="text-xs text-[#5B6D66]">{r.preferred_time}</p>
                  </div>
                  <Badge tone={r.status === 'accepted' ? 'sage' : 'amber'}>{r.status}</Badge>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </AppLayout>
  )
}
