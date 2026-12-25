import React, { useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { ShieldCheck } from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge, Card } from '../../components/ui/Card'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'

export function InsightsPage() {
  const [days, setDays] = useState(14)
  const [data, setData] = useState<any>(null)

  useEffect(() => {
    apiRequest(`/api/insights/dashboard?days=${days}`).then(setData).catch(() => null)
  }, [days])

  const series = data?.series || []
  const summary = data?.summary || {}

  return (
    <AppLayout>
      <SEOHead
        title="Progress & Insights"
        description="View your mood, sleep, activity, and screen-time graphs grounded in real wellness logs."
        canonicalPath="/app/insights"
        noIndex
      />
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-medium text-[#1A352C]">Progress & Insights</h1>
            <p className="text-sm text-[#5B6D66] mt-1">
              Calm, honest reflections built strictly from your logged or synced data.
            </p>
          </div>
          <div className="inline-flex rounded-full bg-white border border-[#2D5A4B]/12 p-1">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                  days === d ? 'bg-[#2D5A4B] text-white' : 'text-[#4B5F57]'
                }`}
              >
                {d} days
              </button>
            ))}
          </div>
        </div>

        {/* Summary chips */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-4">
            <p className="text-xs text-[#5B6D66]">Average Mood</p>
            <p className="font-display text-2xl font-semibold text-[#1A352C] mt-1">
              {summary.avg_mood ? `${summary.avg_mood} / 5` : 'No logs'}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[#5B6D66]">Average Sleep</p>
            <p className="font-display text-2xl font-semibold text-[#1A352C] mt-1">
              {summary.avg_sleep_hours ? `${summary.avg_sleep_hours} hrs` : 'No logs'}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[#5B6D66]">Avg Activity</p>
            <p className="font-display text-2xl font-semibold text-[#1A352C] mt-1">
              {summary.avg_activity_minutes ? `${summary.avg_activity_minutes} min` : 'No logs'}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[#5B6D66]">Avg Screen Time</p>
            <p className="font-display text-2xl font-semibold text-[#1A352C] mt-1">
              {summary.avg_screen_time_hours ? `${summary.avg_screen_time_hours} hrs` : 'No logs'}
            </p>
          </Card>
        </div>

        {/* 4 Wellness Graphs */}
        <div className="grid lg:grid-cols-2 gap-5">
          <Card className="space-y-3">
            <h2 className="font-display text-xl text-[#1A352C]">Mood & Stress</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[1, 5]} tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 16, fontSize: 12 }} />
                  <Line type="monotone" dataKey="mood" name="Mood" stroke="#2D5A4B" strokeWidth={2.5} dot={{ r: 3 }} connectNulls />
                  <Line type="monotone" dataKey="stress" name="Stress" stroke="#D98C72" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-xl text-[#1A352C]">Sleep (Hours)</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 16, fontSize: 12 }} />
                  <Area type="monotone" dataKey="sleep_hours" name="Sleep hrs" stroke="#7F73A8" fill="#EAE6F3" strokeWidth={2} connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-xl text-[#1A352C]">Activity (Minutes)</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 16, fontSize: 12 }} />
                  <Bar dataKey="activity_minutes" name="Active min" fill="#4C826E" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-xl text-[#1A352C]">Screen Time (Hours)</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EBE7" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#5B6D66' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 16, fontSize: 12 }} />
                  <Bar dataKey="screen_time_hours" name="Screen hrs" fill="#D98C72" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Honest observations */}
        <Card className="bg-[#F2F7F4]/80 border-[#DCE8E2] space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display text-xl text-[#1A352C]">Your Gentle Summary</h2>
            <Badge tone="sage"><ShieldCheck className="h-3 w-3" /> Non-diagnostic</Badge>
          </div>
          <ul className="space-y-1.5 text-sm text-[#2E423B]">
            {(data?.observations || []).map((obs: string, idx: number) => (
              <li key={idx}>• {obs}</li>
            ))}
          </ul>
          <p className="text-xs text-[#5B6D66]">{data?.disclaimer}</p>
        </Card>
      </div>
    </AppLayout>
  )
}
