'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react'
import { useToastStore, type ToastVariant } from '@/store/toast.store'

const STYLES: Record<
  ToastVariant,
  { icon: typeof CheckCircle2; accent: string; ring: string; iconColor: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: 'border-l-4 border-l-[#23865A]',
    ring: 'bg-[#23865A]/12',
    iconColor: 'text-[#1B6A47]',
  },
  error: {
    icon: AlertCircle,
    accent: 'border-l-4 border-l-[#D94B45]',
    ring: 'bg-[#D94B45]/12',
    iconColor: 'text-[#B02E29]',
  },
  warning: {
    icon: AlertTriangle,
    accent: 'border-l-4 border-l-[#E99A35]',
    ring: 'bg-[#E99A35]/16',
    iconColor: 'text-[#8F5306]',
  },
  info: {
    icon: Info,
    accent: 'border-l-4 border-l-[#101817]',
    ring: 'bg-[#EAF2EF]',
    iconColor: 'text-[#1E2B28]',
  },
}

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore()

  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      className="fixed bottom-4 right-4 z-[9998] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const cfg = STYLES[t.variant]
          const Icon = cfg.icon
          return (
            <motion.div
              key={t.id}
              role={t.variant === 'error' ? 'alert' : 'status'}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border border-[#A3B197]/70 bg-white/95 backdrop-blur-md p-3.5 shadow-[0_14px_34px_-14px_rgba(16,24,23,0.28)] ${cfg.accent}`}
            >
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${cfg.ring}`}>
                <Icon className={`h-4.5 w-4.5 ${cfg.iconColor}`} />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                {t.title && (
                  <p className="text-[13px] font-bold text-[#1E2B28] leading-snug">{t.title}</p>
                )}
                <p className="text-[13px] text-[#44534D] leading-snug break-words">{t.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="p-1 rounded-md text-[#52615B] hover:text-[#1E2B28] hover:bg-[#EAF2EF] transition-colors shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
