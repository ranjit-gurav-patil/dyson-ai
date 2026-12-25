import React from 'react'
import { HeartHandshake, Phone, ExternalLink } from 'lucide-react'

interface Resource {
  region: string
  name: string
  contact: string
  note?: string
}

const DEFAULT_RESOURCES: Resource[] = [
  {
    region: 'India · 24/7 Free',
    name: 'Tele-MANAS (Govt. of India)',
    contact: '14416 / 1800-891-4416',
    note: 'Confidential support in Marathi, Hindi, English & 17+ languages.',
  },
  {
    region: 'India · 24/7 Free',
    name: 'KIRAN Helpline',
    contact: '1800-599-0019',
    note: 'National mental health rehabilitation line.',
  },
  {
    region: 'India · Mon–Sat',
    name: 'iCall (TISS Mumbai)',
    contact: '9152987821',
    note: '8 AM – 10 PM · Marathi, Hindi & English.',
  },
  {
    region: 'Emergency',
    name: 'India 112 · USA/Canada 988',
    contact: 'https://findahelpline.com',
    note: 'Free local crisis support worldwide.',
  },
]

export function SafetyBanner({
  resources,
  compact = false,
}: {
  resources?: Resource[]
  compact?: boolean
}) {
  const list = resources && resources.length > 0 ? resources : DEFAULT_RESOURCES

  return (
    <div
      role="alert"
      className="rounded-3xl border border-rose-200 bg-rose-50/90 p-5 text-rose-950 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
          <HeartHandshake className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-base font-semibold text-rose-950">
            You deserve real human care right now
          </h3>
          <p className="mt-1 text-sm text-rose-900/85">
            MindBloom AI is not a crisis service or medical provider. If you feel overwhelmed, unsafe, or are thinking about hurting yourself, please reach out to someone who can support you immediately:
          </p>
          <div className={`mt-3 grid gap-2.5 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
            {list.slice(0, 4).map((res) => (
              <div
                key={res.name}
                className="rounded-2xl border border-rose-200/80 bg-white/90 px-3.5 py-2.5"
              >
                <p className="text-[11px] font-medium uppercase tracking-wide text-rose-700">
                  {res.region}
                </p>
                <p className="text-sm font-semibold text-[#1E2E28]">{res.name}</p>
                {res.contact.startsWith('http') ? (
                  <a
                    href={res.contact}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#2D5A4B] hover:underline mt-0.5"
                  >
                    findahelpline.com <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-rose-800 mt-0.5">
                    <Phone className="h-3.5 w-3.5" /> {res.contact}
                  </p>
                )}
                {res.note && <p className="text-xs text-[#5B6D66] mt-0.5">{res.note}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
