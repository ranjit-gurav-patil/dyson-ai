import React, { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Globe, Menu, Phone, X } from 'lucide-react'
import { BrandLogo } from './BrandLogo'
import { Button } from '../ui/Button'
import { useI18n } from '../../context/I18nContext'
import { useAuth } from '../../context/AuthContext'
import { LANGUAGE_LABELS, LanguageCode } from '../../i18n/translations'

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang } = useI18n()
  return (
    <div className={`inline-flex items-center gap-1 rounded-full bg-white/80 border border-[#2D5A4B]/12 p-1 ${className}`}>
      <Globe className="h-3.5 w-3.5 text-[#5B6D66] ml-1.5" aria-hidden="true" />
      {(['en', 'hi', 'mr'] as LanguageCode[]).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
            lang === code
              ? 'bg-[#2D5A4B] text-white'
              : 'text-[#4B5F57] hover:bg-[#DCE8E2]/50'
          }`}
          aria-label={`Switch language to ${LANGUAGE_LABELS[code].label}`}
        >
          {code === 'en' ? 'EN' : code === 'hi' ? 'हिं' : 'मरा'}
        </button>
      ))}
    </div>
  )
}

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { t } = useI18n()
  const { user } = useAuth()
  const location = useLocation()

  const navLinks = [
    { label: t('nav_features'), href: '/#features' },
    { label: t('nav_programs'), href: '/#programs' },
    { label: t('nav_safety'), href: '/#safety' },
    { label: t('nav_contact'), href: '/contact' },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-bloom-aura">
      {/* Gentle helpline strip */}
      <div className="bg-[#1A352C] text-[#E6F0EC] text-xs py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 text-center">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Phone className="h-3 w-3 text-[#D98C72]" /> {t('need_urgent_help')}
          </span>
          <span className="text-[#CFE0D8]">{t('helpline_short')}</span>
          <Link to="/disclaimer" className="underline decoration-[#D98C72]/80 hover:text-white">
            More resources
          </Link>
        </div>
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#2D5A4B]/8 bg-[#FAF8F4]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="MindBloom AI Home">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {navLinks.map((item) =>
              item.href.startsWith('/#') ? (
                <a
                  key={item.label}
                  href={location.pathname === '/' ? item.href.replace('/', '') : item.href}
                  className="text-sm font-medium text-[#43564E] hover:text-[#1A352C] transition"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.label}
                  to={item.href}
                  className="text-sm font-medium text-[#43564E] hover:text-[#1A352C] transition"
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <LanguageSwitcher />
            {user ? (
              <Link to="/app/dashboard">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">{t('cta_signin')}</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">{t('cta_signup')}</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-xl text-[#1A352C] hover:bg-[#DCE8E2]/60"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-[#2D5A4B]/10 bg-[#FAF8F4] px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2">
              {navLinks.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="px-3 py-2 rounded-xl text-sm font-medium text-[#2E423B] hover:bg-[#DCE8E2]/50"
                >
                  {item.label}
                </a>
              ))}
            </div>
            <div className="pt-2 border-t border-[#2D5A4B]/10 flex flex-wrap items-center justify-between gap-3">
              <LanguageSwitcher />
              <div className="flex items-center gap-2">
                {user ? (
                  <Link to="/app/dashboard" onClick={() => setMenuOpen(false)}>
                    <Button size="sm">Dashboard</Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setMenuOpen(false)}>
                      <Button variant="outline" size="sm">{t('cta_signin')}</Button>
                    </Link>
                    <Link to="/register" onClick={() => setMenuOpen(false)}>
                      <Button size="sm">{t('cta_signup')}</Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#2D5A4B]/10 bg-[#F3EFE7]/80 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2 space-y-3">
            <BrandLogo showTagline />
            <p className="text-sm text-[#5B6D66] max-w-md leading-relaxed">
              A warm, zero-cost AI wellness companion built with open-source technology to help you navigate stress, overthinking, and daily emotional growth. MindBloom AI does not replace licensed mental-health treatment or emergency care.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-[#1A352C] mb-3">Explore</h4>
            <ul className="space-y-2 text-sm text-[#5B6D66]">
              <li><a href="/#features" className="hover:text-[#1A352C]">Wellness Features</a></li>
              <li><a href="/#programs" className="hover:text-[#1A352C]">7 & 30-Day Programs</a></li>
              <li><Link to="/register" className="hover:text-[#1A352C]">Create Free Account</Link></li>
              <li><Link to="/contact" className="hover:text-[#1A352C]">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm text-[#1A352C] mb-3">Trust & Legal</h4>
            <ul className="space-y-2 text-sm text-[#5B6D66]">
              <li><Link to="/privacy" className="hover:text-[#1A352C]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#1A352C]">Terms of Service</Link></li>
              <li><Link to="/disclaimer" className="hover:text-[#1A352C]">Wellness Disclaimer & Helplines</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#2D5A4B]/10 py-4 px-4 text-center text-xs text-[#6B7D76]">
          © {new Date().getFullYear()} MindBloom AI. Built with care for calmer minds. Support in English, हिन्दी & मराठी.
        </div>
      </footer>
    </div>
  )
}
