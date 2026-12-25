import React, { useState } from 'react'
import { CheckCircle2, Mail, Send } from 'lucide-react'
import { PublicLayout } from '../../components/layout/PublicLayout'
import { Card } from '../../components/ui/Card'
import { Input, Textarea } from '../../components/ui/Input'
import { Button } from '../../components/ui/Button'
import { SEOHead } from '../../lib/seo'
import { apiRequest } from '../../lib/api'

export function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sentRef, setSentRef] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await apiRequest<{ message: string; reference_id: string }>('/api/contact', {
        method: 'POST',
        auth: false,
        body: form,
      })
      setSentRef(res.reference_id)
      setForm({ name: '', email: '', subject: '', message: '' })
    } catch (err: any) {
      setError(err.message || 'Could not send message.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <PublicLayout>
      <SEOHead
        title="Contact Us"
        description="Get in touch with the MindBloom AI team for support, feedback, mentor inquiries, or privacy questions."
        canonicalPath="/contact"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          name: 'Contact MindBloom AI',
        }}
      />
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#DCE8E2] text-[#2D5A4B]">
            <Mail className="h-5 w-5" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#1A352C]">Contact MindBloom AI</h1>
          <p className="text-sm text-[#5B6D66]">
            Questions about privacy, mentorship, Marathi/Hindi support, or feedback? We'd love to hear from you.
          </p>
        </div>

        <Card>
          {sentRef ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="h-12 w-12 text-[#2D5A4B] mx-auto" />
              <h2 className="font-display text-2xl text-[#1A352C]">Message received</h2>
              <p className="text-sm text-[#5B6D66]">
                Thank you for reaching out. Reference ID: <span className="font-mono font-semibold">{sentRef}</span>
              </p>
              <Button variant="outline" onClick={() => setSentRef(null)}>Send another message</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800">
                  {error}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Your Name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Riya Sharma"
                />
                <Input
                  label="Email Address"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                />
              </div>
              <Input
                label="Subject"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="How can we help?"
              />
              <Textarea
                label="Message"
                rows={5}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Write your note here... (For urgent mental health help, please call Tele-MANAS 14416 or 112.)"
              />
              <Button type="submit" loading={loading}>
                <Send className="h-4 w-4" /> Send Message
              </Button>
            </form>
          )}
        </Card>
      </section>
    </PublicLayout>
  )
}
