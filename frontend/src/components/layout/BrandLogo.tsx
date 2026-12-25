import React from 'react'
import { cn } from '../../lib/utils'

export function BrandLogo({ className, showTagline = false }: { className?: string; showTagline?: boolean }) {
  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="18" fill="#2D5A4B" />
        <path
          d="M32 13C25 21 22 29 22 36.5C22 42.5 26.5 47.5 32 47.5C37.5 47.5 42 42.5 42 36.5C42 29 39 21 32 13Z"
          fill="#DCE8E2"
          fillOpacity="0.94"
        />
        <path
          d="M32 23.5C21 25.5 14 32.5 14 39.5C14 44 18 47.5 24 47.5C27.5 47.5 30.5 45.5 32 42.5C33.5 45.5 36.5 47.5 40 47.5C46 47.5 50 44 50 39.5C50 32.5 43 25.5 32 23.5Z"
          fill="#D98C72"
          fillOpacity="0.82"
        />
        <circle cx="32" cy="36.5" r="4.5" fill="#FAF8F4" />
      </svg>
      <div className="leading-tight">
        <span className="font-display text-lg font-semibold tracking-tight text-[#1A352C] block">
          MindBloom <span className="text-[#4C826E]">AI</span>
        </span>
        {showTagline && (
          <span className="text-[11px] text-[#5B6D66] block">A healthier mind. A better you.</span>
        )}
      </div>
    </div>
  )
}
