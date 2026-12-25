import React, { useEffect, useState } from 'react'
import { CheckCircle2, Clock, Compass, Sparkles } from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Textarea } from '../../components/ui/Input'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'

export function JourneyPage() {
  const [programs, setPrograms] = useState<any[]>([])
  const [selected, setSelected] = useState<any | null>(null)
  const [reflection, setReflection] = useState('')
  const [saving, setSaving] = useState(false)

  const loadPrograms = async () => {
    const res = await apiRequest<{ programs: any[] }>('/api/programs')
    setPrograms(res.programs || [])
    if (selected) {
      const updated = (res.programs || []).find((p) => p.id === selected.id)
      if (updated) setSelected(updated)
    } else if (res.programs?.length) {
      setSelected(res.programs[0])
    }
  }

  useEffect(() => {
    loadPrograms()
  }, [])

  const enroll = async (programId: string) => {
    await apiRequest('/api/programs/enroll', { method: 'POST', body: { program_id: programId } })
    loadPrograms()
  }

  const completeDay = async (programId: string, dayNumber: number) => {
    setSaving(true)
    try {
      await apiRequest(`/api/programs/${programId}/complete-day`, {
        method: 'POST',
        body: { day_number: dayNumber, reflection },
      })
      setReflection('')
      await loadPrograms()
    } finally {
      setSaving(false)
    }
  }

  const completedDays: number[] = selected?.enrollment?.completed_days || []
  const nextDayObj = selected?.days?.find((d: any) => !completedDays.includes(d.day)) || selected?.days?.[0]

  return (
    <AppLayout>
      <SEOHead
        title="Wellness Journey"
        description="Personalized 7-day and 30-day mental wellness programs on MindBloom AI."
        canonicalPath="/app/journey"
        noIndex
      />
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#1A352C]">Wellness Journey</h1>
          <p className="text-sm text-[#5B6D66] mt-1">
            Gentle 7-day resets and 30-day renewal programs designed for just 8–12 minutes a day.
          </p>
        </div>

        {/* Program Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {programs.map((p) => {
            const isSelected = selected?.id === p.id
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelected(p)}
                className={`text-left rounded-3xl p-5 border transition ${
                  isSelected
                    ? 'bg-[#1A352C] text-white border-[#1A352C] shadow-md'
                    : 'calm-card hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${isSelected ? 'text-[#F2C4B4]' : 'text-[#4C826E]'}`}>
                    {p.duration_days} Days
                  </span>
                  {p.recommended && (
                    <Badge tone={isSelected ? 'bloom' : 'sage'}>
                      <Sparkles className="h-3 w-3" /> For you
                    </Badge>
                  )}
                </div>
                <h2 className={`font-display text-lg font-medium mt-2 ${isSelected ? 'text-white' : 'text-[#1A352C]'}`}>
                  {p.title}
                </h2>
                <p className={`text-xs mt-1.5 line-clamp-2 ${isSelected ? 'text-[#CFE0D8]' : 'text-[#5B6D66]'}`}>
                  {p.subtitle}
                </p>
                <div className="mt-4 space-y-1.5">
                  <div className={`h-1.5 rounded-full overflow-hidden ${isSelected ? 'bg-white/20' : 'bg-[#DCE8E2]'}`}>
                    <div
                      className={`h-full rounded-full ${isSelected ? 'bg-[#D98C72]' : 'bg-[#2D5A4B]'}`}
                      style={{ width: `${p.progress_percent || 0}%` }}
                    />
                  </div>
                  <p className={`text-[11px] ${isSelected ? 'text-[#DCE8E2]' : 'text-[#5B6D66]'}`}>
                    {p.enrollment ? `${p.progress_percent}% completed` : 'Not started yet'}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Selected Program Detail */}
        {selected && (
          <div className="grid lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-5 space-y-4">
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-[#2D5A4B]" />
                <Badge tone="sage">{selected.difficulty}</Badge>
                <span className="text-xs text-[#5B6D66] inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> ~{selected.daily_minutes} min/day
                </span>
              </div>
              <h2 className="font-display text-2xl font-medium text-[#1A352C]">{selected.title}</h2>
              <p className="text-sm text-[#5B6D66] leading-relaxed">{selected.subtitle}</p>

              {!selected.enrollment ? (
                <Button onClick={() => enroll(selected.id)} className="w-full" size="lg">
                  Start This {selected.duration_days}-Day Journey
                </Button>
              ) : nextDayObj ? (
                <div className="rounded-2xl bg-[#F2F7F4] border border-[#DCE8E2] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#2D5A4B]">
                      Up Next · Day {nextDayObj.day}
                    </span>
                    <span className="text-xs text-[#5B6D66]">{nextDayObj.duration_minutes} min</span>
                  </div>
                  <h3 className="font-display text-lg text-[#1A352C]">{nextDayObj.title}</h3>
                  <p className="text-sm text-[#2E423B] leading-relaxed">{nextDayObj.practice}</p>
                  <p className="text-xs italic text-[#5B6D66]">Prompt: {nextDayObj.reflection_prompt}</p>
                  <Textarea
                    rows={2}
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                    placeholder="Optional short reflection..."
                  />
                  <Button
                    loading={saving}
                    onClick={() => completeDay(selected.id, nextDayObj.day)}
                    className="w-full"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Complete Day {nextDayObj.day}
                  </Button>
                </div>
              ) : null}
            </Card>

            <Card className="lg:col-span-7 space-y-3 max-h-[520px] overflow-y-auto">
              <h3 className="font-display text-xl font-medium text-[#1A352C]">Daily Plan</h3>
              <div className="space-y-2.5">
                {selected.days.map((d: any) => {
                  const done = completedDays.includes(d.day)
                  return (
                    <div
                      key={d.day}
                      className={`rounded-2xl border p-3.5 flex items-start justify-between gap-3 ${
                        done ? 'bg-[#F2F7F4] border-[#BAD3C7]' : 'bg-white border-[#2D5A4B]/10'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#2D5A4B]">Day {d.day}</span>
                          <span className="text-[11px] text-[#6B7D76]">· {d.phase}</span>
                        </div>
                        <p className="text-sm font-medium text-[#1A352C] mt-0.5">{d.title}</p>
                        <p className="text-xs text-[#5B6D66] mt-0.5">{d.practice}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => completeDay(selected.id, d.day)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition ${
                          done
                            ? 'bg-[#2D5A4B] text-white'
                            : 'bg-[#FAF8F4] border border-[#2D5A4B]/15 text-[#2D5A4B] hover:bg-[#DCE8E2]'
                        }`}
                      >
                        {done ? 'Done ✓' : 'Mark done'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
