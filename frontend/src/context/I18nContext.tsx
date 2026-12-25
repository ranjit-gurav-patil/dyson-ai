import React, { createContext, useContext, useState } from 'react'
import { LanguageCode, translations } from '../i18n/translations'

interface I18nContextValue {
  lang: LanguageCode
  setLang: (lang: LanguageCode) => void
  t: (key: string) => string
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined)

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('mindbloom_lang') as LanguageCode | null
      if (saved === 'en' || saved === 'hi' || saved === 'mr') return saved
    } catch {
      // ignore
    }
    return 'en'
  })

  const setLang = (next: LanguageCode) => {
    setLangState(next)
    try {
      localStorage.setItem('mindbloom_lang', next)
    } catch {
      // ignore
    }
    document.documentElement.lang = next
  }

  const t = (key: string) => translations[lang]?.[key] || translations.en[key] || key

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
