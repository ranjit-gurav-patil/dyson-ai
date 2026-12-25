export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}

export const MOOD_OPTIONS = [
  { value: 'radiant', label: 'Radiant', emoji: '✨', score: 5, color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  { value: 'grateful', label: 'Grateful', emoji: '🌿', score: 5, color: 'bg-sage-100 text-sage-900 border-sage-200' },
  { value: 'calm', label: 'Calm', emoji: '😌', score: 4, color: 'bg-teal-50 text-teal-800 border-teal-200' },
  { value: 'okay', label: 'Okay', emoji: '🙂', score: 3, color: 'bg-stone-100 text-stone-700 border-stone-200' },
  { value: 'tired', label: 'Tired', emoji: '😴', score: 2, color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  { value: 'stressed', label: 'Stressed', emoji: '😣', score: 2, color: 'bg-amber-50 text-amber-900 border-amber-200' },
  { value: 'anxious', label: 'Anxious', emoji: '💭', score: 2, color: 'bg-mist-100 text-indigo-900 border-purple-200' },
  { value: 'low', label: 'Low', emoji: '🌧️', score: 1, color: 'bg-bloom-50 text-bloom-700 border-bloom-200' },
] as const

export function getMoodEmoji(label?: string): string {
  return MOOD_OPTIONS.find((m) => m.value === label)?.emoji || '🙂'
}

export function formatShortDate(iso?: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return iso
  }
}

export function formatRelativeTime(iso?: string): string {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}
