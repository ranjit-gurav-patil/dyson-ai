import React from 'react'
import { cn } from '../../lib/utils'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, className, id, ...props }: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#1E2E28]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'w-full rounded-2xl border border-[#2D5A4B]/15 bg-white/90 px-4 py-2.5 text-sm text-[#1E2E28] placeholder:text-[#7E8F88] focus:border-[#2D5A4B] focus:outline-none focus:ring-2 focus:ring-[#2D5A4B]/15 transition',
          error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-200',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-rose-600">{error}</p>}
      {hint && !error && <p className="text-xs text-[#5B6D66]">{hint}</p>}
    </div>
  )
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
}

export function Textarea({ label, error, className, id, ...props }: TextareaProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#1E2E28]">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        className={cn(
          'w-full rounded-2xl border border-[#2D5A4B]/15 bg-white/90 px-4 py-2.5 text-sm text-[#1E2E28] placeholder:text-[#7E8F88] focus:border-[#2D5A4B] focus:outline-none focus:ring-2 focus:ring-[#2D5A4B]/15 transition resize-y',
          error && 'border-rose-400',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  )
}
