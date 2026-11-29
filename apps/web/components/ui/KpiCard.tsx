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
    title: 'text-[#074139]/70',
    iconBox: 'bg-[#E6F5F2] text-[#074139] border border-[#CAEDE6]/40',
    value: 'text-[#074139]',
  },
  amber: {
    title: 'text-amber-700',
    iconBox: 'bg-amber-50 text-amber-700 border border-amber-200/50',
    value: 'text-amber-700',
  },
  emerald: {
    title: 'text-emerald-700',
    iconBox: 'bg-emerald-50 text-emerald-700 border border-emerald-200/50',
    value: 'text-emerald-800',
  },
  rose: {
    title: 'text-rose-700',
    iconBox: 'bg-rose-50 text-rose-700 border border-rose-200/50',
    value: 'text-rose-700',
  },
  blue: {
    title: 'text-blue-700',
    iconBox: 'bg-blue-50 text-blue-700 border border-blue-200/50',
    value: 'text-blue-700',
  },
  gray: {
    title: 'text-gray-400',
    iconBox: 'bg-gray-50 text-gray-400 border border-gray-200',
    value: 'text-gray-400',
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
      className={`bg-white border border-[#CAEDE6]/60 rounded-2xl px-4.5 py-3.5 sm:px-5 sm:py-4 shadow-xs hover:border-[#074139]/20 transition-all ${className}`}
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
        <div className="mt-0.5 flex items-center justify-between text-[0.6875rem] text-gray-400 gap-2">
          {subtitle && (
            <div className="truncate">
              {typeof subtitle === 'string' ? (
                <span className="text-[0.6875rem] text-gray-400">{subtitle}</span>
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
