'use client'

import React from 'react'
import { LucideIcon } from 'lucide-react'
import { microgrammaBold } from '@/lib/fonts'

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
  variant?: 'default' | 'amber' | 'emerald' | 'rose' | 'blue' | 'gray'
  /** Optional container class name overrides */
  className?: string
  /** Optional value text class name overrides */
  valueClassName?: string
}

const VARIANTS = {
  default: {
    title: 'text-[#78857F]',
    iconBox: 'bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]/40',
    value: 'text-[#263431]',
  },
  amber: {
    title: 'text-[#E99A35]',
    iconBox: 'bg-[#E99A35]/12 text-[#B57018] border border-[#E99A35]/30',
    value: 'text-[#B57018]',
  },
  emerald: {
    title: 'text-[#23865A]',
    iconBox: 'bg-[#23865A]/12 text-[#23865A] border border-[#23865A]/30',
    value: 'text-[#23865A]',
  },
  rose: {
    title: 'text-[#D94B45]',
    iconBox: 'bg-[#D94B45]/12 text-[#D94B45] border border-[#D94B45]/30',
    value: 'text-[#D94B45]',
  },
  blue: {
    title: 'text-[#2A2720]',
    iconBox: 'bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197]/50',
    value: 'text-[#263431]',
  },
  gray: {
    title: 'text-[#78857F]',
    iconBox: 'bg-[#EAF2EF] text-[#78857F] border border-[#A3B197]/40',
    value: 'text-[#78857F]',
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
    return <IconComponent className="h-4 w-4" />
  }

  const iconElement = renderIcon()

  return (
    <div
      className={`bg-white border border-[#A3B197]/50 rounded-2xl px-4.5 py-3.5 sm:px-5 sm:py-4 shadow-xs hover:border-[#2A2720]/35 transition-all ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-[10px] font-bold uppercase tracking-wider font-michroma leading-tight break-words flex-1 min-w-0 ${v.title}`}>
          {title}
        </p>
        {iconElement && (
          <div className={`p-1.5 rounded-lg shrink-0 ${v.iconBox}`}>
            {iconElement}
          </div>
        )}
      </div>

      <p className={`${microgrammaBold.className} text-2xl font-bold mt-1.5 ${v.value} ${valueClassName}`}>
        {isLoading ? '—' : value}
      </p>

      {(subtitle || action) ? (
        <div className="mt-0.5 flex items-center justify-between text-[0.6875rem] text-[#78857F] gap-2">
          {subtitle && (
            <div className="truncate">
              {typeof subtitle === 'string' ? (
                <span className="text-[0.6875rem] text-[#78857F]">{subtitle}</span>
              ) : (
                subtitle
              )}
            </div>
          )}
          {action && <div className="ml-auto shrink-0">{action}</div>}
        </div>
      ) : null}
    </div>
  )
}

export default KpiCard
