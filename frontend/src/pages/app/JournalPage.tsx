import React, { useEffect, useState } from 'react'
import { BookHeart, Trash2 } from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input, Textarea } from '../../components/ui/Input'
import { SafetyBanner } from '../../components/ui/SafetyBanner'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'
import { MOOD_OPTIONS, formatShortDate, getMoodEmoji } from '../../lib/utils'

const EMOTION_TAGS = ['Grateful', 'Hopeful', 'Calm', 'Tired', 'Stressed', 'Overwhelmed', 'Lonely', 'Proud', 'Anxious']

export function JournalPage() {
  const [entries, setEntries] = useState<any[]>([])
  const [moodLabel, setMoodLabel] = useState('calm')
  const [moodScore, setMoodScore] = useState(4)
  const [energy, setEnergy] = useState(3)
  const [stress, setStress] = useState(2)
  const [sleepHours, setSleepHours] = useState('7.5')
  const [activityMinutes, setActivityMinutes] = useState('30')
  const [screenHours, setScreenHours] = useState('4')
  const [title, setTitle] = useState('')
  const [entryText, setEntryText] = useState('')
  const [gratitudeNote, setGratitudeNote] = useState('')
  const [emotions, setEmotions] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [safetyResources, setSafetyResources] = useState<any[] | null>(null)
  const [feedback, setFeedback] = useState('')

  const loadEntries = async () => {
    const res = await apiRequest<{ entries: any[] }>('/api/journal?limit=30')
    setEntries(res.entries || [])
  }

  useEffect(() => {
    loadEntries()
  }, [])

  const toggleEmotion = (e: string) => {
    setEmotions((prev) => (prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e]))
  }

  const handleSave = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setSaving(true)
    setFeedback('')
    setSafetyResources(null)
    try {
      const res = await apiRequest<{ entry: any; safety: any }>('/api/journal', {
        method: 'POST',
        body: {
          mood_score: moodScore,
          mood_label: moodLabel,
          energy_level: energy,
          stress_level: stress,
          sleep_hours: sleepHours ? Number(sleepHours) : null,
          activity_minutes: activityMinutes ? Number(activityMinutes) : null,
          screen_time_hours: screenHours ? Number(screenHours) : null,
          title,
          entry_text: entryText,
          gratitude_note: gratitudeNote,
          emotions,
        },
      })
      setEntries((prev) => [res.entry, ...prev])
      setTitle('')
      setEntryText('')
      setGratitudeNote('')
      setEmotions([])
      setFeedback('Journal entry saved privately.')
      if (res.safety?.flagged) {
        setSafetyResources(res.safety.resources)
      }
      setTimeout(() => setFeedback(''), 3000)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/journal/${id}`, { method: 'DELETE' })
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }

  return (
    <AppLayout>
      <SEOHead
        title="Mood Journal"
        description="Track your daily mood, emotions, sleep, and private reflections."
        canonicalPath="/app/journal"
        noIndex
      />
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#1A352C]">Mood & Emotional Journal</h1>
          <p className="text-sm text-[#5B6D66] mt-1">A quiet space to name what you feel without judgment.</p>
        </div>

        {safetyResources && <SafetyBanner resources={safetyResources} />}

        <div className="grid lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-6 space-y-5">
            <h2 className="font-display text-xl font-medium text-[#1A352C]">Today's Check-In</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <p className="text-xs font-medium text-[#4B5F57] mb-2">How are you feeling?</p>
                <div className="grid grid-cols-4 gap-2">
                  {MOOD_OPTIONS.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => {
                        setMoodLabel(m.value)
                        setMoodScore(m.score)
                      }}
                      className={`rounded-2xl border py-2 px-1 flex flex-col items-center gap-0.5 transition ${
                        moodLabel === m.value
                          ? 'bg-[#2D5A4B] border-[#2D5A4B] text-white'
                          : 'bg-[#FAF8F4] border-[#2D5A4B]/10 hover:bg-[#F2F7F4]'
                      }`}
                    >
                      <span className="text-lg">{m.emoji}</span>
                      <span className="text-[11px] font-medium">{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Energy</span><span className="font-semibold">{energy}/5</span>
                  </div>
                  <input type="range" min={1} max={5} value={energy} onChange={(e) => setEnergy(Number(e.target.value))} className="w-full accent-[#2D5A4B]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Stress</span><span className="font-semibold">{stress}/5</span>
                  </div>
                  <input type="range" min={1} max={5} value={stress} onChange={(e) => setStress(Number(e.target.value))} className="w-full accent-[#D98C72]" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Input label="Sleep (hrs)" type="number" step="0.5" min="0" max="20" value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} />
                <Input label="Activity (min)" type="number" min="0" max="720" value={activityMinutes} onChange={(e) => setActivityMinutes(e.target.value)} />
                <Input label="Screen (hrs)" type="number" step="0.5" min="0" max="24" value={screenHours} onChange={(e) => setScreenHours(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#4B5F57]">Emotions present</p>
                <div className="flex flex-wrap gap-1.5">
                  {EMOTION_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleEmotion(tag)}
                      className={`rounded-full px-3 py-1 text-xs border transition ${
                        emotions.includes(tag)
                          ? 'bg-[#DCE8E2] border-[#2D5A4B]/30 text-[#1A352C] font-medium'
                          : 'bg-white border-[#2D5A4B]/12 text-[#5B6D66]'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <Input
                label="Headline (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="A quiet afternoon after a busy morning..."
              />
              <Textarea
                label="What's on your mind?"
                rows={4}
                value={entryText}
                onChange={(e) => setEntryText(e.target.value)}
                placeholder="Write freely — this journal is yours alone..."
              />
              <Input
                label="One small gratitude (optional)"
                value={gratitudeNote}
                onChange={(e) => setGratitudeNote(e.target.value)}
                placeholder="Warm chai, a kind text, morning sunlight..."
              />

              <div className="flex items-center gap-3">
                <Button type="submit" loading={saving}>
                  <BookHeart className="h-4 w-4" /> Save Entry
                </Button>
                {feedback && <span className="text-xs font-medium text-[#2D5A4B]">{feedback}</span>}
              </div>
            </form>
          </Card>

          <div className="lg:col-span-6 space-y-3">
            <h2 className="font-display text-xl font-medium text-[#1A352C]">Recent Entries</h2>
            {entries.length === 0 ? (
              <Card className="py-12 text-center text-sm text-[#5B6D66]">
                No journal entries yet. Your first reflection starts on the left.
              </Card>
            ) : (
              entries.map((entry) => (
                <Card key={entry.id} className="space-y-2.5 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{getMoodEmoji(entry.mood_label)}</span>
                      <div>
                        <p className="font-semibold text-sm text-[#1A352C]">
                          {entry.title || `Feeling ${entry.mood_label}`}
                        </p>
                        <p className="text-[11px] text-[#6B7D76]">
                          {formatShortDate(entry.date)} · Mood {entry.mood_score}/5
                          {entry.sleep_hours ? ` · ${entry.sleep_hours}h sleep` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="text-stone-400 hover:text-rose-600 p-1"
                      aria-label="Delete entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {entry.entry_text && (
                    <p className="text-sm text-[#394D45] leading-relaxed whitespace-pre-line">{entry.entry_text}</p>
                  )}
                  {entry.gratitude_note && (
                    <p className="text-xs text-[#2D5A4B] bg-[#F2F7F4] rounded-xl px-3 py-2">
                      Grateful for: {entry.gratitude_note}
                    </p>
                  )}
                  {entry.emotions?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.emotions.map((em: string) => (
                        <Badge key={em} tone="neutral">{em}</Badge>
                      ))}
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
