import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import {
  ArrowRight,
  BookHeart,
  CheckCircle2,
  Circle,
  Compass,
  Flame,
  Gamepad2,
  MessageCircleHeart,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useI18n } from '../../context/I18nContext'
import { MOOD_OPTIONS } from '../../lib/utils'

interface Habit {
  id: string
  title: string
  category: string
  completed_today: boolean
  streak: number
}

export function DashboardPage() {
  const { user } = useAuth()
  const { t } = useI18n()
  const [dashboard, setDashboard] = useState<any>(null)
  const [habits, setHabits] = useState<Habit[]>([])
  const [newHabitTitle, setNewHabitTitle] = useState('')
  const [quickMoodMsg, setQuickMoodMsg] = useState('')
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    try {
      const [dashRes, habitRes] = await Promise.all([
        apiRequest('/api/insights/dashboard?days=14'),
        apiRequest('/api/habits'),
      ])
      setDashboard(dashRes)
      setHabits(habitRes.habits || [])
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? t('good_morning') : hour < 17 ? t('good_afternoon') : t('good_evening')
  const firstName = user?.full_name?.split(' ')[0] || 'friend'

  const handleQuickMood = async (m: (typeof MOOD_OPTIONS)[number]) => {
    try {
      await apiRequest('/api/journal', {
        method: 'POST',
        body: {
          mood_score: m.score,
          mood_label: m.value,
          energy_level: m.score,
          stress_level: Math.max(1, 6 - m.score),
          title: `Quick check-in: ${m.label}`,
          entry_text: '',
        },
      })
      setQuickMoodMsg(`Saved "${m.label}" check-in!`)
      loadData()
      setTimeout(() => setQuickMoodMsg(''), 3000)
    } catch {
      // ignore
    }
  }

  const handleToggleHabit = async (habitId: string) => {
    try {
      const res = await apiRequest<{ completed: boolean; streak: number }>(`/api/habits/${habitId}/toggle`, {
        method: 'POST',
        body: {},
      })
      setHabits((prev) =>
        prev.map((h) => (h.id === habitId ? { ...h, completed_today: res.completed, streak: res.streak } : h))
      )
      loadData()
    } catch {
      // ignore
    }
  }

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newHabitTitle.trim()) return
    try {
      const res = await apiRequest<{ habit: Habit }>('/api/habits', {
        method: 'POST',
        body: { title: newHabitTitle.trim(), category: 'mindfulness' },
      })
      setHabits((prev) => [...prev, res.habit])
      setNewHabitTitle('')
    } catch {
      // ignore
    }
  }

  const summary = dashboard?.summary || {}
  const motivation = dashboard?.daily_motivation

  return (
    <AppLayout>
      <SEOHead
        title="Dashboard"
        description="Your private MindBloom AI wellness dashboard."
        canonicalPath="/app/dashboard"
        noIndex
      />
      <div className="space-y-6">
        {/* Greeting Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#4C826E]">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#1A352C] mt-1">
              {greeting}, {firstName}.
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/app/companion">
              <Button>
                <MessageCircleHeart className="h-4 w-4" /> Talk to AI Companion
              </Button>
            </Link>
            <Link to="/app/journal">
              <Button variant="outline">
                <BookHeart className="h-4 w-4" /> Write Journal
              </Button>
            </Link>
          </div>
        </div>

        {/* Daily Motivation + Quick Mood Check-in */}
        <div className="grid lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 bg-[#1A352C] text-[#FAF8F4] border-none relative overflow-hidden">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#4C826E]/30 blur-2xl" />
            <div className="relative space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DCE8E2]">
                <Sparkles className="h-3.5 w-3.5 text-[#F2C4B4]" /> Daily Gentle Reflection
              </span>
              <blockquote className="font-display text-xl sm:text-2xl leading-snug text-white">
                "{motivation?.quote || 'You don’t have to bloom all at once. Quiet roots still mean you’re growing.'}"
              </blockquote>
              <p className="text-xs sm:text-sm text-[#CFE0D8]">
                {motivation?.prompt || 'What is one small kindness you can offer yourself today?'}
              </p>
            </div>
          </Card>

          <Card className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-medium text-[#1A352C]">Quick Mood Check-In</h2>
                {quickMoodMsg && <Badge tone="sage">{quickMoodMsg}</Badge>}
              </div>
              <p className="text-xs text-[#5B6D66] mt-0.5">Tap how you feel right now to log it.</p>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {MOOD_OPTIONS.slice(0, 8).map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => handleQuickMood(m)}
                  className="rounded-2xl border border-[#2D5A4B]/10 bg-[#FAF8F4] hover:bg-[#DCE8E2]/60 py-2 px-1 flex flex-col items-center gap-0.5 transition active:scale-95"
                >
                  <span className="text-xl" aria-hidden="true">{m.emoji}</span>
                  <span className="text-[11px] font-medium text-[#2E423B]">{m.label}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs text-[#5B6D66]">
              <Sun className="h-4 w-4 text-[#D98C72]" /> Avg Mood (14d)
            </div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#1A352C] mt-2">
              {summary.avg_mood ? `${summary.avg_mood} / 5` : '—'}
            </p>
            <p className="text-[11px] text-[#6B7D76] mt-0.5">
              {summary.logged_days_count ? `${summary.logged_days_count} day(s) logged` : 'Log your first check-in'}
            </p>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs text-[#5B6D66]">
              <Moon className="h-4 w-4 text-[#7F73A8]" /> Avg Sleep
            </div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#1A352C] mt-2">
              {summary.avg_sleep_hours ? `${summary.avg_sleep_hours}h` : '—'}
            </p>
            <p className="text-[11px] text-[#6B7D76] mt-0.5">From journal or devices</p>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs text-[#5B6D66]">
              <CheckCircle2 className="h-4 w-4 text-[#4C826E]" /> Habits Today
            </div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#1A352C] mt-2">
              {summary.habits_completed_today ?? 0} / {summary.habits_total ?? habits.length}
            </p>
            <p className="text-[11px] text-[#6B7D76] mt-0.5">Tiny consistent steps</p>
          </Card>

          <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs text-[#5B6D66]">
              <Gamepad2 className="h-4 w-4 text-[#2D5A4B]" /> Mindful Sessions
            </div>
            <p className="font-display text-2xl sm:text-3xl font-semibold text-[#1A352C] mt-2">
              {summary.activities_completed ?? 0}
            </p>
            <p className="text-[11px] text-[#6B7D76] mt-0.5">Games, breathwork & puzzles</p>
          </Card>
        </div>

        {/* Chart + Daily Habits */}
        <div className="grid lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-medium text-[#1A352C]">Mood Trend (14 Days)</h2>
                <p className="text-xs text-[#5B6D66]">Real self-logged entries only — never fabricated.</p>
              </div>
              <Link to="/app/insights" className="text-xs font-medium text-[#2D5A4B] hover:underline flex items-center gap-1">
                Full insights <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="h-56 rounded-2xl bg-[#F2F7F4] animate-pulse" />
            ) : (summary.logged_days_count || 0) === 0 ? (
              <div className="h-56 rounded-2xl bg-[#FAF8F4] border border-dashed border-[#2D5A4B]/20 flex flex-col items-center justify-center text-center p-6">
                <p className="text-sm font-medium text-[#1A352C]">Your mood ribbon will grow here</p>
                <p className="text-xs text-[#5B6D66] mt-1 max-w-xs">
                  Tap any emoji in Quick Mood Check-In above or write a journal entry to begin plotting your trend.
                </p>
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dashboard?.series || []}>
                    <defs>
                      <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2D5A4B" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#2D5A4B" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: 16, border: '1px solid #DCE8E2', fontSize: 12 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="mood"
                      name="Mood (1–5)"
                      stroke="#2D5A4B"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#moodGrad)"
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-medium text-[#1A352C]">Daily Habits</h2>
              <Badge tone="sage">{habits.filter((h) => h.completed_today).length}/{habits.length} done</Badge>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {habits.length === 0 ? (
                <p className="text-xs text-[#5B6D66] py-6 text-center">Add a small, kind habit below.</p>
              ) : (
                habits.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => handleToggleHabit(h.id)}
                    className={`w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 border text-left transition ${
                      h.completed_today
                        ? 'bg-[#F2F7F4] border-[#BAD3C7] text-[#1A352C]'
                        : 'bg-white border-[#2D5A4B]/10 hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {h.completed_today ? (
                        <CheckCircle2 className="h-4.5 w-4.5 text-[#2D5A4B] shrink-0" />
                      ) : (
                        <Circle className="h-4.5 w-4.5 text-[#9AAEA6] shrink-0" />
                      )}
                      <span className={`text-sm truncate ${h.completed_today ? 'line-through text-[#5B6D66]' : 'text-[#1E2E28]'}`}>
                        {h.title}
                      </span>
                    </div>
                    {h.streak > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B26148] shrink-0">
                        <Flame className="h-3.5 w-3.5" /> {h.streak}d
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>

            <form onSubmit={handleAddHabit} className="flex gap-2">
              <input
                type="text"
                value={newHabitTitle}
                onChange={(e) => setNewHabitTitle(e.target.value)}
                placeholder="Add a tiny habit..."
                className="flex-1 rounded-full border border-[#2D5A4B]/15 bg-[#FAF8F4] px-4 py-2 text-xs focus:outline-none focus:border-[#2D5A4B]"
              />
              <Button type="submit" size="sm" aria-label="Add habit">
                <Plus className="h-4 w-4" />
              </Button>
            </form>
          </Card>
        </div>

        {/* Gentle Shortcuts */}
        <div className="grid sm:grid-cols-3 gap-4">
          <Link to="/app/journey" className="calm-card rounded-3xl p-5 hover:-translate-y-0.5 transition flex items-center gap-3.5">
            <span className="h-11 w-11 rounded-2xl bg-[#EAE6F3] text-[#5B4E87] flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-sm text-[#1A352C]">7 & 30-Day Journey</p>
              <p className="text-xs text-[#5B6D66]">Continue a guided program</p>
            </div>
          </Link>
          <Link to="/app/activities" className="calm-card rounded-3xl p-5 hover:-translate-y-0.5 transition flex items-center gap-3.5">
            <span className="h-11 w-11 rounded-2xl bg-[#DCE8E2] text-[#2D5A4B] flex items-center justify-center shrink-0">
              <Gamepad2 className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-sm text-[#1A352C]">Breathe & Mind Games</p>
              <p className="text-xs text-[#5B6D66]">4-7-8 pacer & puzzles</p>
            </div>
          </Link>
          <Link to="/app/mentors" className="calm-card rounded-3xl p-5 hover:-translate-y-0.5 transition flex items-center gap-3.5">
            <span className="h-11 w-11 rounded-2xl bg-[#FDF3EF] text-[#B26148] flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="font-semibold text-sm text-[#1A352C]">Mentor Directory</p>
              <p className="text-xs text-[#5B6D66]">Connect with human peers</p>
            </div>
          </Link>
        </div>
      </div>
    </AppLayout>
  )
}
