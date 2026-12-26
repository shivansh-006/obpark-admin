'use client'

import React from 'react'
import { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface KpiCardProps {
  /** The title/label for the metric (e.g. "Avg Order Value", "Total Sales") */
  title: string
  /** The primary metric value (e.g. "₹4,250", 128, etc.) */
  value: React.ReactNode
  /** Icon component (LucideIcon) or custom JSX node */
  icon?: LucideIcon | React.ReactNode
  /** Subtitle or footer description (e.g. "Per active order", "Last 7 days") */
  subtitle?: React.ReactNode
  /** Optional action or button placed at the bottom right */
  action?: React.ReactNode
  /** Whether the metric is currently loading */
  isLoading?: boolean
  /** Visual color theme variant */
  variant?: 'default' | 'amber' | 'emerald' | 'rose' | 'blue' | 'gray' | 'dark' | 'lime'
  /** Optional container class name overrides */
  className?: string
  /** Optional value text class name overrides */
  valueClassName?: string
}

const VARIANTS = {
  default: {
    card: 'bg-white/60 backdrop-blur-xl backdrop-saturate-150 border-white/85 ring-1 ring-[#101817]/[0.06] hover:bg-white/70 hover:ring-[#52615B]/35 shadow-[0_8px_24px_-12px_rgba(16,24,23,0.14),inset_0_1px_0_rgba(255,255,255,0.95)]',
    title: 'text-[#52615B]',
    iconBox: 'bg-[#EAF2EF]/75 text-[#1E2B28] border border-white/80',
    value: 'text-[#1E2B28]',
    subtitle: 'text-[#52615B]',
  },
  amber: {
    card: 'bg-white/60 backdrop-blur-xl backdrop-saturate-150 border-white/85 ring-1 ring-[#E99A35]/30 hover:bg-white/70 hover:ring-[#E99A35]/55 shadow-[0_8px_24px_-12px_rgba(16,24,23,0.14),inset_0_1px_0_rgba(255,255,255,0.95)]',
    title: 'text-[#8F5306]',
    iconBox: 'bg-[#E99A35]/15 text-[#8F5306] border border-[#E99A35]/30',
    value: 'text-[#8F5306]',
    subtitle: 'text-[#52615B]',
  },
  emerald: {
    card: 'bg-white/60 backdrop-blur-xl backdrop-saturate-150 border-white/85 ring-1 ring-[#23865A]/25 hover:bg-white/70 hover:ring-[#23865A]/55 shadow-[0_8px_24px_-12px_rgba(16,24,23,0.14),inset_0_1px_0_rgba(255,255,255,0.95)]',
    title: 'text-[#1B6A47]',
    iconBox: 'bg-[#23865A]/15 text-[#1B6A47] border border-[#23865A]/25',
    value: 'text-[#1B6A47]',
    subtitle: 'text-[#52615B]',
  },
  rose: {
    card: 'bg-white/60 backdrop-blur-xl backdrop-saturate-150 border-white/85 ring-1 ring-[#D94B45]/25 hover:bg-white/70 hover:ring-[#D94B45]/55 shadow-[0_8px_24px_-12px_rgba(16,24,23,0.14),inset_0_1px_0_rgba(255,255,255,0.95)]',
    title: 'text-[#B02E29]',
    iconBox: 'bg-[#D94B45]/15 text-[#B02E29] border border-[#D94B45]/25',
    value: 'text-[#B02E29]',
    subtitle: 'text-[#52615B]',
  },
  blue: {
    card: 'bg-white/60 backdrop-blur-xl backdrop-saturate-150 border-white/85 ring-1 ring-[#A3B197]/45 hover:bg-white/70 hover:ring-[#2A2720]/40 shadow-[0_8px_24px_-12px_rgba(16,24,23,0.14),inset_0_1px_0_rgba(255,255,255,0.95)]',
    title: 'text-[#263431]',
    iconBox: 'bg-[#D5E24A]/35 text-[#1E2B28] border border-white/80',
    value: 'text-[#1E2B28]',
    subtitle: 'text-[#52615B]',
  },
  gray: {
    card: 'bg-[#EAF2EF]/58 backdrop-blur-xl backdrop-saturate-150 border-white/80 ring-1 ring-[#A3B197]/35 hover:bg-[#EAF2EF]/72 shadow-[0_8px_24px_-12px_rgba(16,24,23,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]',
    title: 'text-[#52615B]',
    iconBox: 'bg-white/70 text-[#52615B] border border-white/80',
    value: 'text-[#44534D]',
    subtitle: 'text-[#52615B]',
  },
  dark: {
    card: 'bg-[#101817]/88 backdrop-blur-xl border-[#2A2720] hover:border-[#D5E24A]/50 text-[#EAF2EF] shadow-[0_12px_30px_-14px_rgba(16,24,23,0.55),inset_0_1px_0_rgba(255,255,255,0.12)]',
    title: 'text-[#A3B197]',
    iconBox: 'bg-[#D5E24A]/15 text-[#D5E24A] border border-[#D5E24A]/30',
    value: 'text-white',
    subtitle: 'text-[#A3B197]',
  },
  lime: {
    card: 'bg-[#D5E24A]/86 backdrop-blur-xl border-white/70 hover:bg-[#C6D43B]/92 shadow-[0_10px_28px_-14px_rgba(16,24,23,0.22),inset_0_1px_0_rgba(255,255,255,0.75)]',
    title: 'text-[#2A2720]',
    iconBox: 'bg-[#101817] text-[#D5E24A] border border-[#2A2720]',
    value: 'text-[#101817]',
    subtitle: 'text-[#2A2720]/80',
  },
}

export function KpiCard({
  title,
  value,
  icon,
  subtitle,
  action,
  isLoading = false,
  variant = 'default',
  className = '',
  valueClassName = '',
}: KpiCardProps) {
  const v = VARIANTS[variant] || VARIANTS.default

  const renderIcon = () => {
    if (!icon) return null
    if (React.isValidElement(icon)) return icon
    const IconComponent = icon as LucideIcon
    return <IconComponent className="h-4.5 w-4.5" />
  }

  const iconElement = renderIcon()

  return (
    <div
      className={cn(
        'rounded-2xl border px-4.5 py-4 sm:px-5 sm:py-4.5',
        'shadow-[0_1px_2px_rgba(16,24,23,0.04),0_8px_24px_-16px_rgba(16,24,23,0.14)]',
        'transition-[border-color,box-shadow,transform] duration-150 ease-out hover:shadow-[0_2px_6px_rgba(16,24,23,0.06),0_14px_28px_-18px_rgba(16,24,23,0.2)]',
        v.card,
        className
      )}
    >
      <div className="flex items-start justify-between gap-2.5">
        <p className={cn('text-[12.5px] font-semibold leading-snug flex-1 min-w-0', v.title)}>
          {title}
        </p>
        {iconElement && (
          <div className={cn('h-8.5 w-8.5 rounded-xl flex items-center justify-center shrink-0', v.iconBox)}>
            {iconElement}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="mt-2.5 h-8 w-24 rounded-lg bg-[#DCE8E3]/80 animate-pulse" aria-hidden="true" />
      ) : (
        <p
          className={cn(
            'text-[1.625rem] sm:text-[1.75rem] font-bold tracking-tight tabular-nums leading-tight mt-2',
            v.value,
            valueClassName
          )}
        >
          {value}
        </p>
      )}

      {(subtitle || action) && (
        <div className={cn('mt-2 flex items-center justify-between text-xs gap-2', v.subtitle)}>
          {subtitle && (
            <div className="min-w-0 truncate">
              {typeof subtitle === 'string' ? <span>{subtitle}</span> : subtitle}
            </div>
          )}
          {action && <div className="ml-auto shrink-0">{action}</div>}
        </div>
      )}
    </div>
  )
}

export default KpiCard
