import React from 'react'
import { cn } from '../../lib/utils'

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('calm-card rounded-3xl p-5 sm:p-6', className)} {...props}>
      {children}
    </div>
  )
}

export function Badge({
  children,
  tone = 'sage',
  className,
}: {
  children: React.ReactNode
  tone?: 'sage' | 'bloom' | 'mist' | 'neutral' | 'amber' | 'rose'
  className?: string
}) {
  const tones = {
    sage: 'bg-[#DCE8E2] text-[#1A352C]',
    bloom: 'bg-[#FDF3EF] text-[#B26148] border border-[#F2C4B4]/70',
    mist: 'bg-[#EAE6F3] text-[#4E4376]',
    neutral: 'bg-stone-100 text-stone-700',
    amber: 'bg-amber-50 text-amber-800 border border-amber-200/70',
    rose: 'bg-rose-50 text-rose-800 border border-rose-200/80',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  )
}
