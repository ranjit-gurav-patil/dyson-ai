import React from 'react'
import { cn } from '../../lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'bloom' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants = {
    primary: 'bg-[#2D5A4B] text-white hover:bg-[#23483C] shadow-sm active:scale-[0.98]',
    secondary: 'bg-[#DCE8E2] text-[#1A352C] hover:bg-[#CBE0D6]',
    outline: 'border border-[#2D5A4B]/20 bg-white/70 text-[#1E2E28] hover:bg-[#F2F7F4]',
    ghost: 'text-[#4B5F57] hover:bg-[#DCE8E2]/45 hover:text-[#1A352C]',
    bloom: 'bg-[#D98C72] text-white hover:bg-[#C67B62] shadow-sm',
    danger: 'bg-rose-600 text-white hover:bg-rose-700',
  }

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs rounded-full',
    md: 'px-5 py-2.5 text-sm rounded-full',
    lg: 'px-7 py-3.5 text-base rounded-full',
  }

  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2D5A4B]/40 disabled:opacity-55 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
      )}
      {children}
    </button>
  )
}
