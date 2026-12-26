'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type BadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'lime'
  | 'dark'

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  success: 'bg-[#23865A]/12 text-[#1B6A47] border-[#23865A]/30',
  warning: 'bg-[#E99A35]/16 text-[#8F5306] border-[#E99A35]/35',
  danger: 'bg-[#D94B45]/12 text-[#B02E29] border-[#D94B45]/30',
  info: 'bg-[#3B6D8C]/12 text-[#27506A] border-[#3B6D8C]/30',
  neutral: 'bg-[#EAF2EF] text-[#44534D] border-[#A3B197]/65',
  lime: 'bg-[#D5E24A]/35 text-[#1E2B28] border-[#A3B197]/80',
  dark: 'bg-[#101817] text-[#D5E24A] border-[#2A2720]',
}

export interface BadgeProps {
  variant?: BadgeVariant
  icon?: ReactNode
  children: ReactNode
  className?: string
  title?: string
}

export function Badge({
  variant = 'neutral',
  icon,
  children,
  className,
  title,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-tight whitespace-nowrap',
        BADGE_CLASSES[variant],
        className
      )}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      {children}
    </span>
  )
}
