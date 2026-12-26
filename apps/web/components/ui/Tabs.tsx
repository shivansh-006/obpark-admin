'use client'

import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface TabOption<T extends string = string> {
  id: T
  label: string
  icon?: ReactNode
  count?: number
}

interface TabsProps<T extends string = string> {
  options: TabOption<T>[]
  value: T
  onChange: (value: T) => void
  layoutId?: string
  variant?: 'segmented' | 'pills'
  className?: string
}

export function Tabs<T extends string = string>({
  options,
  value,
  onChange,
  layoutId = 'obpark-tabs',
  variant = 'segmented',
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center gap-1 overflow-x-auto max-w-full',
        variant === 'segmented'
          ? 'p-1 rounded-xl bg-[#EAF2EF] border border-[#A3B197]/60 shadow-[inset_0_1px_2px_rgba(16,24,23,0.05)]'
          : 'gap-2',
        className
      )}
    >
      {options.map((tab) => {
        const active = tab.id === value
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative inline-flex items-center gap-2 px-3.5 py-2 text-[13px] font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors duration-150',
              active
                ? variant === 'segmented'
                  ? 'text-[#1E2B28]'
                  : 'text-[#D5E24A]'
                : 'text-[#44534D] hover:text-[#1E2B28]',
              variant === 'pills' &&
                !active &&
                'bg-white border border-[#A3B197]/60 hover:bg-[#EAF2EF]'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className={cn(
                  'absolute inset-0 rounded-lg',
                  variant === 'segmented'
                    ? 'bg-white border border-[#A3B197]/50 shadow-[0_1px_3px_rgba(16,24,23,0.08)]'
                    : 'bg-[#101817] border border-[#2A2720] shadow-xs'
                )}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={cn(
                    'px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums leading-none',
                    active
                      ? variant === 'segmented'
                        ? 'bg-[#D5E24A]/45 text-[#1E2B28]'
                        : 'bg-[#D5E24A] text-[#101817]'
                      : 'bg-[#DCE8E3] text-[#44534D]'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
