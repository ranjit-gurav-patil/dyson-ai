import { useEffect } from 'react'

interface SEOProps {
  title: string
  description: string
  canonicalPath?: string
  noIndex?: boolean
  jsonLd?: Record<string, unknown> | Record<string, unknown>[]
}

const SITE_ORIGIN = (import.meta.env.VITE_SITE_URL || 'https://mindbloom-ai.onrender.com').replace(/\/$/, '')

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export function SEOHead({
  title,
  description,
  canonicalPath = '/',
  noIndex = false,
  jsonLd,
}: SEOProps) {
  useEffect(() => {
    const fullTitle = title.includes('MindBloom') ? title : `${title} | MindBloom AI`
    document.title = fullTitle

    const canonicalUrl = `${SITE_ORIGIN}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`

    setMetaTag('name', 'description', description)
    setMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow')
    setMetaTag('property', 'og:title', fullTitle)
    setMetaTag('property', 'og:description', description)
    setMetaTag('property', 'og:url', canonicalUrl)
    setMetaTag('name', 'twitter:title', fullTitle)
    setMetaTag('name', 'twitter:description', description)

    let linkCanonical = document.querySelector('link[rel="canonical"]')
    if (!linkCanonical) {
      linkCanonical = document.createElement('link')
      linkCanonical.setAttribute('rel', 'canonical')
      document.head.appendChild(linkCanonical)
    }
    linkCanonical.setAttribute('href', canonicalUrl)

    const existingScript = document.getElementById('mindbloom-jsonld')
    if (existingScript) existingScript.remove()

    if (jsonLd) {
      const script = document.createElement('script')
      script.id = 'mindbloom-jsonld'
      script.type = 'application/ld+json'
      script.text = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }

    return () => {
      const script = document.getElementById('mindbloom-jsonld')
      if (script) script.remove()
    }
  }, [title, description, canonicalPath, noIndex, jsonLd])

  return null
}
