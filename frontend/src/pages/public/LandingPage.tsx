import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  BookHeart,
  Compass,
  Gamepad2,
  HeartHandshake,
  LineChart,
  Lock,
  MessageCircleHeart,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react'
import { PublicLayout } from '../../components/layout/PublicLayout'
import { Button } from '../../components/ui/Button'
import { Badge, Card } from '../../components/ui/Card'
import { SEOHead } from '../../lib/seo'
import { useI18n } from '../../context/I18nContext'

const FEATURES = [
  {
    icon: MessageCircleHeart,
    title: 'Empathetic AI Companion',
    desc: 'Warm, judgment-free conversations with user-approved memory and support in English, Hindi & Marathi.',
    accent: 'bg-[#DCE8E2] text-[#2D5A4B]',
  },
  {
    icon: BookHeart,
    title: 'Mood Tracking & Journal',
    desc: 'Check in daily, reflect privately, and gently notice patterns in emotions, energy, and stress.',
    accent: 'bg-[#FDF3EF] text-[#B26148]',
  },
  {
    icon: Compass,
    title: '7 & 30-Day Programs',
    desc: 'Guided journeys for calm resets, quiet overthinking, restful sleep, and steady confidence.',
    accent: 'bg-[#EAE6F3] text-[#5B4E87]',
  },
  {
    icon: Gamepad2,
    title: 'Mind Games & Breathwork',
    desc: 'Interactive memory puzzles, focus sequences, 4-7-8 breathing pacers, and a gratitude jar.',
    accent: 'bg-[#DCE8E2] text-[#2D5A4B]',
  },
  {
    icon: LineChart,
    title: 'Wellness Insights',
    desc: 'Calming graphs for mood, sleep, activity, and screen-time — strictly grounded in your real logs.',
    accent: 'bg-[#FDF3EF] text-[#B26148]',
  },
  {
    icon: Users,
    title: 'Human Peer Mentors',
    desc: 'Connect with supportive mentors across stress, study focus, sleep habits, and life transitions.',
    accent: 'bg-[#EAE6F3] text-[#5B4E87]',
  },
]

const LANDING_JSON_LD = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'MindBloom AI',
    description:
      'Supportive AI-powered mental wellness and personal growth web app with mood journaling, guided programs, breathing exercises, and peer mentorship.',
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    inLanguage: ['en', 'hi', 'mr'],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'MindBloom AI',
    slogan: 'A healthier mind. A better you.',
  },
]

export function LandingPage() {
  const { t } = useI18n()

  return (
    <PublicLayout>
      <SEOHead
        title="MindBloom AI — A healthier mind. A better you."
        description="Build calmer days with MindBloom AI: an empathetic open-source AI wellness companion, daily mood journal, 7/30-day growth programs, breathing exercises, mind games, and peer mentors."
        canonicalPath="/"
        jsonLd={LANDING_JSON_LD}
      />

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="lg:col-span-7 space-y-6"
          >
            <Badge tone="sage" className="px-3.5 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#D98C72]" />
              {t('hero_badge')}
            </Badge>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium text-[#1A352C] leading-[1.08]">
              {t('hero_title')}
            </h1>

            <p className="text-base sm:text-lg text-[#4B5F57] max-w-2xl leading-relaxed">
              {t('hero_subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/register">
                <Button size="lg">
                  {t('cta_start')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  {t('cta_signin')}
                </Button>
              </Link>
            </div>

            <p className="text-xs text-[#6B7D76] flex items-center gap-1.5 pt-1">
              <ShieldCheck className="h-4 w-4 text-[#4C826E] shrink-0" />
              {t('hero_note')}
            </p>
          </motion.div>

          {/* Calming interactive preview card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.75, delay: 0.12 }}
            className="lg:col-span-5 relative"
          >
            <div className="glass-card rounded-[2rem] p-6 sm:p-7 space-y-5 animate-float-slow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-[#4C826E]">Daily Check-In</p>
                  <p className="font-display text-xl text-[#1A352C] mt-0.5">How is your mind today?</p>
                </div>
                <span className="h-10 w-10 rounded-2xl bg-[#DCE8E2] flex items-center justify-center text-lg" aria-hidden="true">
                  🌿
                </span>
              </div>

              <div className="flex justify-between gap-2">
                {['✨', '😌', '🙂', '😣', '💭'].map((em, i) => (
                  <div
                    key={em}
                    className={`flex-1 h-12 rounded-2xl flex items-center justify-center text-xl border ${
                      i === 1
                        ? 'bg-[#2D5A4B] border-[#2D5A4B] shadow-md scale-105'
                        : 'bg-white/80 border-[#2D5A4B]/10'
                    }`}
                    aria-hidden="true"
                  >
                    {em}
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-[#F2F7F4] border border-[#DCE8E2] p-4 space-y-2">
                <p className="text-xs font-semibold text-[#2D5A4B]">MindBloom Companion</p>
                <p className="text-sm text-[#2E423B] leading-relaxed">
                  "It sounds like your mind has been carrying a lot today. Let's pause for one slow 4-6 breath and pick just one gentle step together."
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl bg-white/90 border border-[#2D5A4B]/8 p-3">
                  <p className="font-display text-lg font-semibold text-[#1A352C]">7–30</p>
                  <p className="text-[11px] text-[#5B6D66]">Day Journeys</p>
                </div>
                <div className="rounded-2xl bg-white/90 border border-[#2D5A4B]/8 p-3">
                  <p className="font-display text-lg font-semibold text-[#1A352C]">3</p>
                  <p className="text-[11px] text-[#5B6D66]">EN · हिं · मरा</p>
                </div>
                <div className="rounded-2xl bg-white/90 border border-[#2D5A4B]/8 p-3">
                  <p className="font-display text-lg font-semibold text-[#1A352C]">₹0</p>
                  <p className="text-[11px] text-[#5B6D66]">Open & Free</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="max-w-2xl mb-12">
          <Badge tone="bloom">Thoughtful Wellness Tools</Badge>
          <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1A352C] mt-3">
            Everything you need to feel steadier, in one calm space.
          </h2>
          <p className="text-[#5B6D66] mt-3 leading-relaxed">
            Designed to feel like a quiet morning journal rather than a noisy corporate dashboard.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, idx) => {
            const Icon = f.icon
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.45, delay: idx * 0.05 }}
              >
                <Card className="h-full hover:-translate-y-1 transition-transform duration-200">
                  <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${f.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-xl font-medium text-[#1A352C] mt-4">{f.title}</h3>
                  <p className="text-sm text-[#5B6D66] mt-2 leading-relaxed">{f.desc}</p>
                </Card>
              </motion.div>
            )
          })}
        </div>
      </section>

      {/* Programs Preview */}
      <section id="programs" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-[2.5rem] bg-[#1A352C] text-[#FAF8F4] p-8 sm:p-12 lg:p-14 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-[#DCE8E2]">
              Guided Wellness Programs
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-medium leading-tight">
              Small daily rituals that quietly reshape how you feel.
            </h2>
            <p className="text-[#CFE0D8] leading-relaxed">
              Choose gentle 7-day resets or 30-day renewal plans tailored from your onboarding profile — just 8 to 12 mindful minutes a day.
            </p>
            <div className="pt-2">
              <Link to="/register">
                <Button variant="bloom" size="lg">
                  Start a Free Program <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
            {[
              { days: '7 Days', title: 'Calm Reset', sub: 'Breathing, grounding & digital boundaries.' },
              { days: '7 Days', title: 'Quiet Overthinking', sub: 'Worry windows & gentle thought reframing.' },
              { days: '30 Days', title: 'MindBloom Renewal', sub: 'Resilience, gratitude & healthy habits.' },
              { days: '30 Days', title: 'Rest & Confidence', sub: 'Sleep rituals, movement & self-trust.' },
            ].map((p) => (
              <div key={p.title} className="rounded-3xl bg-white/10 border border-white/12 p-5 backdrop-blur-sm">
                <span className="text-xs font-semibold text-[#F2C4B4]">{p.days}</span>
                <h3 className="font-display text-lg font-medium text-white mt-1">{p.title}</h3>
                <p className="text-xs text-[#CFE0D8] mt-1.5 leading-relaxed">{p.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy, Safety & Devices */}
      <section id="safety" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="bg-[#F2F7F4]/80">
            <Lock className="h-6 w-6 text-[#2D5A4B]" />
            <h3 className="font-display text-xl text-[#1A352C] mt-3">Your Consent First</h3>
            <p className="text-sm text-[#4B5F57] mt-2 leading-relaxed">
              You control what the AI remembers, toggle health data consent anytime, and can permanently delete your account and entries in one click.
            </p>
          </Card>
          <Card className="bg-[#FDF3EF]/85 border-[#F2C4B4]/70">
            <HeartHandshake className="h-6 w-6 text-[#B26148]" />
            <h3 className="font-display text-xl text-[#1A352C] mt-3">Built-in Crisis Safety</h3>
            <p className="text-sm text-[#4B5F57] mt-2 leading-relaxed">
              Automatic English, Hindi, and Marathi self-harm safety detection surfaces immediate human and emergency helplines — never pretending AI is enough.
            </p>
          </Card>
          <Card className="bg-[#EAE6F3]/60 border-purple-200/60">
            <Smartphone className="h-6 w-6 text-[#5B4E87]" />
            <h3 className="font-display text-xl text-[#1A352C] mt-3">Wearable & Mobile Ready</h3>
            <p className="text-sm text-[#4B5F57] mt-2 leading-relaxed">
              Consent-gated sync architecture ready for Android Health Connect and Apple HealthKit, paired with honest manual wellness tracking today.
            </p>
          </Card>
        </div>
      </section>
    </PublicLayout>
  )
}
