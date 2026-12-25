import React from 'react'
import { PublicLayout } from '../../components/layout/PublicLayout'
import { Card } from '../../components/ui/Card'
import { SafetyBanner } from '../../components/ui/SafetyBanner'
import { SEOHead } from '../../lib/seo'

function LegalShell({
  title,
  description,
  canonicalPath,
  heading,
  updated,
  children,
}: {
  title: string
  description: string
  canonicalPath: string
  heading: string
  updated: string
  children: React.ReactNode
}) {
  return (
    <PublicLayout>
      <SEOHead title={title} description={description} canonicalPath={canonicalPath} />
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#1A352C]">{heading}</h1>
          <p className="text-sm text-[#5B6D66] mt-2">Last updated: {updated}</p>
        </div>
        <Card className="space-y-5 text-sm text-[#394D45] leading-relaxed">{children}</Card>
      </section>
    </PublicLayout>
  )
}

export function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      description="How MindBloom AI protects, stores, and lets you control your personal wellness information."
      canonicalPath="/privacy"
      heading="Privacy Policy"
      updated="December 2026"
    >
      <p>
        MindBloom AI treats your emotional reflections, mood logs, and personal goals as deeply sensitive information. We collect only what is necessary to provide the wellness experience you choose.
      </p>
      <h2 className="font-display text-lg font-medium text-[#1A352C]">1. Data You Control</h2>
      <p>
        You explicitly choose whether to enable wellness data processing and AI memory. Approved memories are visible, editable, revocable, and deletable at any time in your AI Companion settings.
      </p>
      <h2 className="font-display text-lg font-medium text-[#1A352C]">2. Security Measures</h2>
      <p>
        Passwords are hashed with bcrypt, API sessions use signed JWT tokens, and revocation lists protect logout. Secrets and database credentials are never exposed in the frontend or version control.
      </p>
      <h2 className="font-display text-lg font-medium text-[#1A352C]">3. Zero Paid Data Selling</h2>
      <p>
        We do not sell your personal reflections, health metrics, or mood journals to advertisers or third-party data brokers.
      </p>
      <h2 className="font-display text-lg font-medium text-[#1A352C]">4. Deletion Rights</h2>
      <p>
        You may permanently erase your account and all associated journals, conversations, memories, habits, and device logs directly from Profile & Settings.
      </p>
    </LegalShell>
  )
}

export function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      description="Terms governing your use of the MindBloom AI mental wellness and personal growth platform."
      canonicalPath="/terms"
      heading="Terms of Service"
      updated="December 2026"
    >
      <p>
        By creating a MindBloom AI account, you agree to use the platform respectfully as a self-guided wellness and personal growth tool.
      </p>
      <h2 className="font-display text-lg font-medium text-[#1A352C]">1. Not Medical Care</h2>
      <p>
        MindBloom AI does not offer medical advice, psychological diagnosis, prescriptions, or emergency intervention. Always consult licensed healthcare professionals for clinical concerns.
      </p>
      <h2 className="font-display text-lg font-medium text-[#1A352C]">2. Peer Mentors</h2>
      <p>
        Mentors registered on MindBloom AI provide supportive, non-clinical peer guidance unless independently verified as licensed professionals.
      </p>
      <h2 className="font-display text-lg font-medium text-[#1A352C]">3. Respectful Conduct</h2>
      <p>
        Please do not submit abusive, harmful, or illegal content, attempt to compromise security controls, or impersonate licensed clinicians.
      </p>
    </LegalShell>
  )
}

export function DisclaimerPage() {
  return (
    <LegalShell
      title="Wellness Disclaimer & Crisis Resources"
      description="Important mental health disclaimer and immediate 24/7 crisis support helplines in India and worldwide."
      canonicalPath="/disclaimer"
      heading="Wellness Disclaimer & Crisis Help"
      updated="December 2026"
    >
      <SafetyBanner />
      <h2 className="font-display text-lg font-medium text-[#1A352C]">Important Notice</h2>
      <p>
        MindBloom AI is an educational, reflective, and habit-building companion powered by open-source AI models and/or local supportive engines. It is <strong>not</strong> a substitute for professional therapy, psychiatry, diagnosis, or crisis intervention.
      </p>
      <p>
        Mood, sleep, activity, and screen-time graphs strictly display information that you manually log or explicitly consent to sync. MindBloom AI never fabricates medical readings or clinical assessments.
      </p>
    </LegalShell>
  )
}
