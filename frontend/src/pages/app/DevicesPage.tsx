import React, { useEffect, useState } from 'react'
import { Activity, CheckCircle2, ShieldCheck, Smartphone, Unplug } from 'lucide-react'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge, Card } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'

export function DevicesPage() {
  const [info, setInfo] = useState<any>(null)
  const [form, setForm] = useState({
    sleep_hours: '7.5',
    activity_minutes: '35',
    steps: '6500',
    screen_time_hours: '3.5',
  })
  const [feedback, setFeedback] = useState('')

  const load = async () => {
    const res = await apiRequest('/api/devices')
    setInfo(res)
  }

  useEffect(() => {
    load()
  }, [])

  const connect = async (provider: string) => {
    await apiRequest('/api/devices/connect', {
      method: 'POST',
      body: { provider, consent_granted: true, permissions: ['sleep', 'activity', 'steps', 'resting_hr'] },
    })
    load()
  }

  const disconnect = async (provider: string) => {
    await apiRequest(`/api/devices/disconnect/${provider}`, { method: 'DELETE' })
    load()
  }

  const submitManual = async (e: React.FormEvent) => {
    e.preventDefault()
    await apiRequest('/api/devices/sync', {
      method: 'POST',
      body: {
        provider: 'manual',
        sleep_hours: form.sleep_hours ? Number(form.sleep_hours) : null,
        activity_minutes: form.activity_minutes ? Number(form.activity_minutes) : null,
        steps: form.steps ? Number(form.steps) : null,
        screen_time_hours: form.screen_time_hours ? Number(form.screen_time_hours) : null,
      },
    })
    setFeedback('Today’s wellness metrics saved and reflected in your Insights!')
    load()
    setTimeout(() => setFeedback(''), 3500)
  }

  return (
    <AppLayout>
      <SEOHead
        title="Device Connections"
        description="Android Health Connect and Apple HealthKit integration-ready wellness hub."
        canonicalPath="/app/devices"
        noIndex
      />
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#1A352C]">Device Connections</h1>
          <p className="text-sm text-[#5B6D66] mt-1">
            Integration-ready architecture for Android Health Connect & Apple HealthKit, plus instant manual logging.
          </p>
        </div>

        <div className="rounded-3xl bg-[#F2F7F4] border border-[#DCE8E2] p-4 flex items-start gap-3 text-xs text-[#2E423B]">
          <ShieldCheck className="h-5 w-5 text-[#2D5A4B] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            {info?.note ||
              'Web browsers cannot read HealthKit or Health Connect directly without a native mobile bridge. MindBloom AI provides the full consent-gated REST contract at /api/devices/sync.'}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {(info?.providers || []).map((p: any) => {
            const conn = p.connection
            return (
              <Card key={p.id} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="h-12 w-12 rounded-2xl bg-[#DCE8E2] text-[#2D5A4B] flex items-center justify-center">
                      <Smartphone className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="font-display text-xl text-[#1A352C]">{p.name}</h2>
                      <p className="text-xs text-[#5B6D66]">{p.platform}</p>
                    </div>
                  </div>
                  <Badge tone={conn ? 'sage' : 'neutral'}>
                    {conn ? <><CheckCircle2 className="h-3 w-3" /> Bridge Ready</> : 'Not Connected'}
                  </Badge>
                </div>
                <p className="text-xs text-[#4B5F57] leading-relaxed">{p.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.supported_metrics.map((m: string) => (
                    <Badge key={m} tone="neutral">{m}</Badge>
                  ))}
                </div>
                <div className="text-[11px] font-mono bg-[#FAF8F4] rounded-xl px-3 py-2 text-[#5B6D66]">
                  SDK: {p.sdk_reference}
                </div>
                <div className="flex gap-2">
                  {conn ? (
                    <Button variant="outline" size="sm" onClick={() => disconnect(p.id)}>
                      <Unplug className="h-4 w-4" /> Revoke Consent & Disconnect
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => connect(p.id)}>
                      Grant Consent & Enable Bridge
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>

        {/* Manual Sync Form */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#2D5A4B]" />
            <h2 className="font-display text-xl text-[#1A352C]">Log Today's Metrics Manually</h2>
          </div>
          <form onSubmit={submitManual} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <Input label="Sleep (hrs)" type="number" step="0.5" value={form.sleep_hours} onChange={(e) => setForm({ ...form, sleep_hours: e.target.value })} />
            <Input label="Activity (min)" type="number" value={form.activity_minutes} onChange={(e) => setForm({ ...form, activity_minutes: e.target.value })} />
            <Input label="Steps" type="number" value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} />
            <Input label="Screen Time (hrs)" type="number" step="0.5" value={form.screen_time_hours} onChange={(e) => setForm({ ...form, screen_time_hours: e.target.value })} />
            <Button type="submit" className="w-full">Save Metrics</Button>
          </form>
          {feedback && <p className="text-xs font-medium text-[#2D5A4B]">{feedback}</p>}
        </Card>
      </div>
    </AppLayout>
  )
}
