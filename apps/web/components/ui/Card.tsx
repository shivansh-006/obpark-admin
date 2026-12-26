'use client'

import type { ReactNode, HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import { microgrammaBold } from '@/lib/fonts'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg'
  tone?: 'default' | 'sage' | 'dark' | 'glass'
}

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-5',
  lg: 'p-6',
}

const TONE_CLASSES = {
  default:
    'bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] shadow-[0_10px_30px_-14px_rgba(16,24,23,0.16),0_2px_6px_-2px_rgba(16,24,23,0.05),inset_0_1px_0_rgba(255,255,255,0.95)]',
  sage:
    'bg-[#EAF2EF]/60 backdrop-blur-xl backdrop-saturate-150 border border-white/75 ring-1 ring-[#A3B197]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]',
  dark:
    'bg-[#101817]/88 backdrop-blur-xl text-[#EAF2EF] border border-[#2A2720] shadow-[0_12px_32px_-14px_rgba(16,24,23,0.55),inset_0_1px_0_rgba(255,255,255,0.10)]',
  glass:
    'bg-white/54 backdrop-blur-2xl backdrop-saturate-180 border border-white/90 ring-1 ring-[#101817]/[0.07] shadow-[0_14px_38px_-16px_rgba(16,24,23,0.22),inset_0_1px_0_rgba(255,255,255,0.98)]',
}

export function Card({
  padding = 'md',
  tone = 'default',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn('rounded-2xl', PADDING_CLASSES[padding], TONE_CLASSES[tone], className)}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-3 flex-wrap', className)}>
      {children}
    </div>
  )
}

export function CardTitle({
  children,
  className,
  display = false,
}: {
  children: ReactNode
  className?: string
  display?: boolean
}) {
  return (
    <h3
      className={cn(
        display
          ? `${microgrammaBold.className} text-[15px] font-bold text-[#1E2B28] tracking-tight`
          : 'text-[15px] font-semibold text-[#1E2B28]',
        className
      )}
    >
      {children}
    </h3>
  )
}

export function CardDescription({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <p className={cn('text-xs sm:text-[13px] text-[#52615B] mt-0.5', className)}>{children}</p>
}

export function PageHeader({
  title,
  description,
  icon,
  actions,
  className,
}: {
  title: string
  description?: string
  icon?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,23,0.04),0_8px_24px_-16px_rgba(16,24,23,0.14)]',
        className
      )}
    >
      <div className="flex items-start sm:items-center gap-3.5 min-w-0">
        {icon && (
          <div className="h-11 w-11 rounded-xl bg-[#101817] border border-[#2A2720] text-[#D5E24A] flex items-center justify-center shrink-0 shadow-xs">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1
            className={`${microgrammaBold.className} text-lg sm:text-xl font-bold text-[#1E2B28] tracking-tight leading-tight`}
          >
            {title}
          </h1>
          {description && (
            <p className="text-[13px] text-[#52615B] mt-1 leading-snug">{description}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap shrink-0">{actions}</div>}
    </div>
  )
}
