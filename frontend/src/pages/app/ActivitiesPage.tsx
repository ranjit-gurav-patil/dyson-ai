import React, { useEffect, useRef, useState } from 'react'
import { Flower2, Heart, Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'

const SYMBOLS = ['🌿', '🌸', '☀️', '🌊', '🦋', '🌙']

function BreathingPacer({ onLog }: { onLog: (type: string, secs: number) => void }) {
  const [mode, setMode] = useState<'box' | '478'>('box')
  const [running, setRunning] = useState(false)
  const [phaseIdx, setPhaseIdx] = useState(0)
  const [tick, setTick] = useState(4)
  const [elapsed, setElapsed] = useState(0)

  const phases =
    mode === 'box'
      ? [
          { label: 'Inhale slowly', seconds: 4, scale: 'scale-125' },
          { label: 'Hold gently', seconds: 4, scale: 'scale-125' },
          { label: 'Exhale softly', seconds: 4, scale: 'scale-90' },
          { label: 'Rest empty', seconds: 4, scale: 'scale-90' },
        ]
      : [
          { label: 'Inhale through nose', seconds: 4, scale: 'scale-125' },
          { label: 'Hold calmly', seconds: 7, scale: 'scale-125' },
          { label: 'Exhale slowly', seconds: 8, scale: 'scale-90' },
        ]

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => {
      setElapsed((e) => e + 1)
      setTick((prev) => {
        if (prev <= 1) {
          setPhaseIdx((i) => {
            const next = (i + 1) % phases.length
            setTick(phases[next].seconds)
            return next
          })
          return 1
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [running, mode])

  const phase = phases[phaseIdx % phases.length]

  const stopAndSave = () => {
    setRunning(false)
    if (elapsed >= 10) {
      onLog(mode === 'box' ? 'box_breathing' : 'breathing_478', elapsed)
    }
    setElapsed(0)
    setPhaseIdx(0)
    setTick(phases[0].seconds)
  }

  return (
    <Card className="flex flex-col items-center text-center space-y-6 py-8">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setRunning(false)
            setMode('box')
            setPhaseIdx(0)
            setTick(4)
          }}
          className={`rounded-full px-4 py-1.5 text-xs font-medium ${mode === 'box' ? 'bg-[#2D5A4B] text-white' : 'bg-[#F2F7F4] text-[#2D5A4B]'}`}
        >
          Box Breathing (4-4-4-4)
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false)
            setMode('478')
            setPhaseIdx(0)
            setTick(4)
          }}
          className={`rounded-full px-4 py-1.5 text-xs font-medium ${mode === '478' ? 'bg-[#2D5A4B] text-white' : 'bg-[#F2F7F4] text-[#2D5A4B]'}`}
        >
          4-7-8 Relax Breath
        </button>
      </div>

      <div className="relative h-56 w-56 flex items-center justify-center">
        <div
          className={`h-40 w-40 rounded-full bg-gradient-to-br from-[#DCE8E2] via-[#BAD3C7] to-[#EAE6F3] transition-transform duration-[3800ms] ease-in-out flex items-center justify-center shadow-inner ${
            running ? phase.scale : 'scale-100'
          }`}
        >
          <div className="h-24 w-24 rounded-full bg-white/90 flex flex-col items-center justify-center shadow-sm">
            <span className="font-display text-3xl font-semibold text-[#1A352C]">{running ? tick : '•'}</span>
            <span className="text-[11px] text-[#5B6D66]">{running ? 'sec' : 'ready'}</span>
          </div>
        </div>
      </div>

      <div>
        <p className="font-display text-2xl text-[#1A352C]">{running ? phase.label : 'Press begin when ready'}</p>
        <p className="text-xs text-[#5B6D66] mt-1">Elapsed: {elapsed}s</p>
      </div>

      <div className="flex gap-3">
        <Button onClick={() => setRunning((r) => !r)}>
          {running ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Begin</>}
        </Button>
        {elapsed > 0 && (
          <Button variant="outline" onClick={stopAndSave}>
            Finish & Log
          </Button>
        )}
      </div>
    </Card>
  )
}

function MemoryMatch({ onWin }: { onWin: (score: number, secs: number) => void }) {
  const buildDeck = () =>
    [...SYMBOLS, ...SYMBOLS]
      .map((symbol, idx) => ({ id: idx, symbol, flipped: false, matched: false }))
      .sort(() => Math.random() - 0.5)

  const [cards, setCards] = useState(buildDeck)
  const [selected, setSelected] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [won, setWon] = useState(false)
  const startRef = useRef(Date.now())

  const reset = () => {
    setCards(buildDeck())
    setSelected([])
    setMoves(0)
    setWon(false)
    startRef.current = Date.now()
  }

  const handleFlip = (index: number) => {
    if (selected.length === 2 || cards[index].flipped || cards[index].matched) return
    const next = cards.map((c, i) => (i === index ? { ...c, flipped: true } : c))
    const sel = [...selected, index]
    setCards(next)
    setSelected(sel)

    if (sel.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = sel
      if (next[a].symbol === next[b].symbol) {
        setTimeout(() => {
          const matchedDeck = next.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c))
          setCards(matchedDeck)
          setSelected([])
          if (matchedDeck.every((c) => c.matched)) {
            setWon(true)
            const secs = Math.round((Date.now() - startRef.current) / 1000)
            onWin(Math.max(100, 1000 - (moves + 1) * 35), secs)
          }
        }, 350)
      } else {
        setTimeout(() => {
          setCards((curr) => curr.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c)))
          setSelected([])
        }, 700)
      }
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl text-[#1A352C]">Calm Memory Match</h2>
          <p className="text-xs text-[#5B6D66]">Gently anchor your focus by pairing botanical tiles.</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="sage">{moves} moves</Badge>
          <Button variant="ghost" size="sm" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 max-w-sm mx-auto py-2">
        {cards.map((c, idx) => (
          <button
            key={c.id}
            type="button"
            onClick={() => handleFlip(idx)}
            className={`aspect-square rounded-2xl text-2xl sm:text-3xl flex items-center justify-center border transition-all duration-200 ${
              c.matched
                ? 'bg-[#DCE8E2] border-[#BAD3C7] scale-95'
                : c.flipped
                ? 'bg-white border-[#2D5A4B] shadow-sm'
                : 'bg-[#2D5A4B] border-[#2D5A4B] text-white/40 hover:bg-[#356958]'
            }`}
          >
            {c.flipped || c.matched ? c.symbol : '✦'}
          </button>
        ))}
      </div>

      {won && (
        <div className="rounded-2xl bg-[#F2F7F4] border border-[#BAD3C7] p-3 text-center text-sm text-[#1A352C]">
          Lovely focus! Completed in <strong>{moves}</strong> moves. Session logged.
        </div>
      )}
    </Card>
  )
}

function FocusSequence({ onWin }: { onWin: (score: number, secs: number) => void }) {
  const colors = [
    { name: 'Sage', cls: 'bg-[#4C826E]' },
    { name: 'Bloom', cls: 'bg-[#D98C72]' },
    { name: 'Mist', cls: 'bg-[#7F73A8]' },
    { name: 'Sun', cls: 'bg-[#D9B66C]' },
  ]
  const [seq, setSeq] = useState<number[]>([])
  const [userSeq, setUserSeq] = useState<number[]>([])
  const [flash, setFlash] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [level, setLevel] = useState(0)
  const [msg, setMsg] = useState('Press Start to watch a gentle color pattern.')

  const playSequence = async (pattern: number[]) => {
    setPlaying(true)
    for (const idx of pattern) {
      setFlash(idx)
      await new Promise((r) => setTimeout(r, 480))
      setFlash(null)
      await new Promise((r) => setTimeout(r, 200))
    }
    setPlaying(false)
  }

  const startRound = () => {
    const next = [Math.floor(Math.random() * 4)]
    setSeq(next)
    setUserSeq([])
    setLevel(1)
    setMsg('Watch closely...')
    playSequence(next).then(() => setMsg('Tap the tiles in the same order'))
  }

  const tapTile = (idx: number) => {
    if (playing || seq.length === 0) return
    const nextUser = [...userSeq, idx]
    setUserSeq(nextUser)
    setFlash(idx)
    setTimeout(() => setFlash(null), 200)

    const pos = nextUser.length - 1
    if (seq[pos] !== idx) {
      setMsg(`Calm pause! Reached level ${level}.`)
      if (level > 1) onWin(level * 100, level * 8)
      setSeq([])
      return
    }
    if (nextUser.length === seq.length) {
      const nextPattern = [...seq, Math.floor(Math.random() * 4)]
      setSeq(nextPattern)
      setUserSeq([])
      setLevel(nextPattern.length)
      setMsg('Lovely! Next pattern...')
      setTimeout(() => {
        playSequence(nextPattern).then(() => setMsg('Your turn'))
      }, 500)
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-xl text-[#1A352C]">Focus Sequence</h2>
          <p className="text-xs text-[#5B6D66]">Follow calm color rhythms to gently reset attention.</p>
        </div>
        <Badge tone="mist">Level {level}</Badge>
      </div>
      <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto py-2">
        {colors.map((c, idx) => (
          <button
            key={c.name}
            type="button"
            onClick={() => tapTile(idx)}
            className={`h-24 rounded-3xl transition-all duration-150 text-white font-medium text-xs ${c.cls} ${
              flash === idx ? 'opacity-100 scale-105 ring-4 ring-[#1A352C]/25' : 'opacity-70 hover:opacity-85'
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="text-center space-y-2">
        <p className="text-xs text-[#5B6D66]">{msg}</p>
        <Button size="sm" onClick={startRound}>
          {seq.length ? 'Restart' : 'Start Focus Round'}
        </Button>
      </div>
    </Card>
  )
}

export function ActivitiesPage() {
  const [tab, setTab] = useState<'breath' | 'memory' | 'focus' | 'gratitude'>('breath')
  const [history, setHistory] = useState<any>(null)
  const [gratItems, setGratItems] = useState(['', '', ''])
  const [gratMsg, setGratMsg] = useState('')

  const loadHistory = async () => {
    const res = await apiRequest('/api/activities/history')
    setHistory(res)
  }

  useEffect(() => {
    loadHistory()
  }, [])

  const logSession = async (game_type: string, score: number, duration_seconds: number) => {
    await apiRequest('/api/activities/log', {
      method: 'POST',
      body: { game_type, score, duration_seconds, completed: true },
    })
    loadHistory()
  }

  const saveGratitude = async (e: React.FormEvent) => {
    e.preventDefault()
    const clean = gratItems.map((i) => i.trim()).filter(Boolean)
    if (!clean.length) return
    await apiRequest('/api/activities/gratitude', {
      method: 'POST',
      body: { items: clean },
    })
    setGratItems(['', '', ''])
    setGratMsg('Added to your Gratitude Jar ✨')
    loadHistory()
    setTimeout(() => setGratMsg(''), 3000)
  }

  return (
    <AppLayout>
      <SEOHead
        title="Games & Activities"
        description="Calming breathing exercises, mind games, memory puzzles, and gratitude activities."
        canonicalPath="/app/activities"
        noIndex
      />
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-medium text-[#1A352C]">Games & Calming Activities</h1>
            <p className="text-sm text-[#5B6D66] mt-1">Short, soothing resets to interrupt stress and overthinking.</p>
          </div>
          <div className="flex gap-2">
            <Badge tone="sage">{history?.stats?.total_sessions ?? 0} sessions</Badge>
            <Badge tone="bloom">{history?.stats?.gratitude_notes ?? 0} gratitude notes</Badge>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ['breath', 'Breathing Pacer'],
            ['memory', 'Memory Match'],
            ['focus', 'Focus Sequence'],
            ['gratitude', 'Gratitude Jar'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id as any)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                tab === id
                  ? 'bg-[#2D5A4B] text-white shadow-sm'
                  : 'bg-white border border-[#2D5A4B]/12 text-[#3D524A] hover:bg-[#F2F7F4]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'breath' && <BreathingPacer onLog={(type, secs) => logSession(type, 100, secs)} />}
        {tab === 'memory' && <MemoryMatch onWin={(score, secs) => logSession('memory_match', score, secs)} />}
        {tab === 'focus' && <FocusSequence onWin={(score, secs) => logSession('focus_sequence', score, secs)} />}
        {tab === 'gratitude' && (
          <div className="grid lg:grid-cols-2 gap-5">
            <Card className="space-y-4">
              <div className="flex items-center gap-2">
                <Flower2 className="h-5 w-5 text-[#D98C72]" />
                <h2 className="font-display text-xl text-[#1A352C]">Drop into your Gratitude Jar</h2>
              </div>
              <form onSubmit={saveGratitude} className="space-y-3">
                {gratItems.map((val, i) => (
                  <input
                    key={i}
                    type="text"
                    value={val}
                    onChange={(e) => {
                      const copy = [...gratItems]
                      copy[i] = e.target.value
                      setGratItems(copy)
                    }}
                    placeholder={`Something small & good #${i + 1}`}
                    className="w-full rounded-2xl border border-[#2D5A4B]/15 bg-[#FAF8F4] px-4 py-2.5 text-sm focus:border-[#2D5A4B] focus:outline-none"
                  />
                ))}
                <div className="flex items-center gap-3">
                  <Button type="submit">
                    <Heart className="h-4 w-4" /> Save Gratitude Note
                  </Button>
                  {gratMsg && <span className="text-xs font-medium text-[#2D5A4B]">{gratMsg}</span>}
                </div>
              </form>
            </Card>
            <Card className="space-y-3 max-h-96 overflow-y-auto">
              <h3 className="font-display text-xl text-[#1A352C] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#D98C72]" /> Your Jar
              </h3>
              {(history?.gratitude_entries || []).length === 0 ? (
                <p className="text-xs text-[#5B6D66] py-6 text-center">Add your first gentle gratitude note.</p>
              ) : (
                history.gratitude_entries.map((g: any) => (
                  <div key={g.id} className="rounded-2xl bg-[#FDF3EF] border border-[#F2C4B4]/60 p-3.5 space-y-1">
                    {g.items.map((it: string, idx: number) => (
                      <p key={idx} className="text-sm text-[#4D2E23]">• {it}</p>
                    ))}
                  </div>
                ))
              )}
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
