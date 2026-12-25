import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react'
import { BrandLogo } from '../../components/layout/BrandLogo'
import { Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'
import { useAuth, UserProfile } from '../../context/AuthContext'
import { useI18n } from '../../context/I18nContext'
import { LanguageCode } from '../../i18n/translations'

const GOAL_OPTIONS = [
  'Reduce daily stress',
  'Quiet overthinking',
  'Feel less lonely',
  'Build self-confidence',
  'Improve sleep quality',
  'Find steady motivation',
  'Build healthy habits',
  'Practice mindfulness',
]

const CHALLENGE_OPTIONS = [
  'Work or study pressure',
  'Racing thoughts at night',
  'Low energy or burnout',
  'Self-doubt or comparison',
  'Too much screen time',
  'Feeling disconnected',
  'Inconsistent sleep',
]

export function OnboardingPage() {
  const navigate = useNavigate()
  const { user, setUser } = useAuth()
  const { setLang } = useI18n()

  const [step, setStep] = useState(0)
  const [goals, setGoals] = useState<string[]>(['Reduce daily stress'])
  const [challenges, setChallenges] = useState<string[]>([])
  const [stressLevel, setStressLevel] = useState(5)
  const [sleepHours, setSleepHours] = useState(7)
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(
    user?.preferred_language || 'en'
  )
  const [supportStyle, setSupportStyle] = useState<'gentle' | 'practical' | 'reflective' | 'motivational'>('gentle')
  const [checkInTime, setCheckInTime] = useState('21:00')
  const [dailyMinutes, setDailyMinutes] = useState(10)
  const [consentData, setConsentData] = useState(true)
  const [consentMemory, setConsentMemory] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    if (list.includes(item)) setList(list.filter((x) => x !== item))
    else setList([...list, item])
  }

  const finishOnboarding = async () => {
    setError('')
    setLoading(true)
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/onboarding', {
        method: 'POST',
        body: {
          primary_goals: goals.length ? goals : ['Reduce daily stress'],
          current_challenges: challenges,
          stress_level: stressLevel,
          sleep_hours_avg: sleepHours,
          preferred_language: preferredLanguage,
          check_in_time: checkInTime,
          support_style: supportStyle,
          daily_minutes_available: dailyMinutes,
          consent_wellness_data: consentData,
          consent_ai_memory: consentMemory,
        },
      })
      setUser(res.user)
      setLang(preferredLanguage)
      navigate('/app/dashboard')
    } catch (err: any) {
      setError(err.message || 'Could not save onboarding profile.')
    } finally {
      setLoading(false)
    }
  }

  const totalSteps = 3

  return (
    <div className="min-h-screen bg-bloom-aura px-4 py-8 sm:py-12">
      <SEOHead
        title="Personalize Your Wellness Space"
        description="Complete your gentle onboarding questionnaire to personalize MindBloom AI."
        canonicalPath="/onboarding"
        noIndex
      />
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <span className="text-xs font-medium text-[#5B6D66] bg-white/80 px-3 py-1 rounded-full border border-[#2D5A4B]/10">
            Step {step + 1} of {totalSteps}
          </span>
        </div>

        {/* Soft progress bar */}
        <div className="h-2 rounded-full bg-[#DCE8E2] overflow-hidden">
          <div
            className="h-full bg-[#2D5A4B] rounded-full transition-all duration-300"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>

        <Card className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {step === 0 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1A352C]">
                  What brings you to MindBloom today?
                </h1>
                <p className="text-sm text-[#5B6D66] mt-1">Select any goals that feel meaningful right now.</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {GOAL_OPTIONS.map((item) => {
                  const active = goals.includes(item)
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(goals, setGoals, item)}
                      className={`rounded-full px-4 py-2 text-sm font-medium border transition ${
                        active
                          ? 'bg-[#2D5A4B] text-white border-[#2D5A4B] shadow-sm'
                          : 'bg-white border-[#2D5A4B]/15 text-[#3D524A] hover:bg-[#F2F7F4]'
                      }`}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>

              <div className="pt-2">
                <p className="text-sm font-medium text-[#1A352C] mb-2.5">Any current challenges? (Optional)</p>
                <div className="flex flex-wrap gap-2">
                  {CHALLENGE_OPTIONS.map((item) => {
                    const active = challenges.includes(item)
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleItem(challenges, setChallenges, item)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                          active
                            ? 'bg-[#FDF3EF] text-[#B26148] border-[#D98C72]'
                            : 'bg-white border-[#2D5A4B]/12 text-[#5B6D66] hover:bg-[#FAF8F4]'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#1A352C]">
                  A quick check on your rhythm
                </h2>
                <p className="text-sm text-[#5B6D66] mt-1">There are no wrong answers — just your starting point.</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <label className="font-medium text-[#1E2E28]">Current stress level</label>
                  <span className="font-semibold text-[#2D5A4B]">{stressLevel} / 10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={stressLevel}
                  onChange={(e) => setStressLevel(Number(e.target.value))}
                  className="w-full accent-[#2D5A4B]"
                />
                <div className="flex justify-between text-[11px] text-[#6B7D76]">
                  <span>Very calm</span>
                  <span>Heavy right now</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <label className="font-medium text-[#1E2E28]">Average sleep per night</label>
                  <span className="font-semibold text-[#2D5A4B]">{sleepHours} hrs</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={12}
                  step={0.5}
                  value={sleepHours}
                  onChange={(e) => setSleepHours(Number(e.target.value))}
                  className="w-full accent-[#2D5A4B]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-[#1E2E28]">Daily calm time available</label>
                  <select
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="w-full rounded-2xl border border-[#2D5A4B]/15 bg-white px-4 py-2.5 text-sm"
                  >
                    <option value={5}>5 minutes / day</option>
                    <option value={10}>10 minutes / day</option>
                    <option value={20}>20 minutes / day</option>
                    <option value={30}>30+ minutes / day</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-[#1E2E28]">Preferred check-in reminder</label>
                  <input
                    type="time"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    className="w-full rounded-2xl border border-[#2D5A4B]/15 bg-white px-4 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#1A352C]">
                  How should your companion support you?
                </h2>
                <p className="text-sm text-[#5B6D66] mt-1">You can change all of these anytime in Settings.</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                {[
                  { id: 'gentle', title: 'Gentle & Warm', desc: 'Soft listening and comforting pacing.' },
                  { id: 'practical', title: 'Practical & Clear', desc: 'Small actionable steps and routines.' },
                  { id: 'reflective', title: 'Reflective', desc: 'Thoughtful journaling questions.' },
                  { id: 'motivational', title: 'Encouraging', desc: 'Uplifting nudges and momentum.' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSupportStyle(opt.id as any)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      supportStyle === opt.id
                        ? 'bg-[#F2F7F4] border-[#2D5A4B] ring-1 ring-[#2D5A4B]/20'
                        : 'bg-white border-[#2D5A4B]/12 hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <p className="font-semibold text-sm text-[#1A352C]">{opt.title}</p>
                    <p className="text-xs text-[#5B6D66] mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-[#1E2E28]">Language</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    ['en', 'English'],
                    ['hi', 'हिन्दी'],
                    ['mr', 'मराठी'],
                  ] as const).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setPreferredLanguage(code)}
                      className={`rounded-2xl py-2 text-sm font-medium border ${
                        preferredLanguage === code
                          ? 'bg-[#2D5A4B] text-white border-[#2D5A4B]'
                          : 'bg-white border-[#2D5A4B]/15 text-[#3D524A]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[#F2F7F4]/80 border border-[#DCE8E2] p-4 space-y-2 text-xs text-[#2E423B]">
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" checked={consentData} onChange={(e) => setConsentData(e.target.checked)} className="mt-0.5 accent-[#2D5A4B]" />
                  <span>Store my wellness check-ins privately to show trends and progress.</span>
                </label>
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" checked={consentMemory} onChange={(e) => setConsentMemory(e.target.checked)} className="mt-0.5 accent-[#2D5A4B]" />
                  <span>Let AI Companion use memories I approve (you can review or revoke anytime).</span>
                </label>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {step > 0 ? (
              <Button variant="ghost" onClick={() => setStep(step - 1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/app/dashboard')}
                className="text-xs text-[#5B6D66] hover:underline"
              >
                Skip for now
              </button>
            )}

            {step < totalSteps - 1 ? (
              <Button onClick={() => setStep(step + 1)}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button loading={loading} onClick={finishOnboarding}>
                <Sparkles className="h-4 w-4" /> Finish & Open Dashboard
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
