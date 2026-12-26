'use client'

import React, { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Info,
  X,
  Loader2,
} from 'lucide-react'
import { useDialogStore, DialogVariant } from '@/store/dialog.store'
import { microgrammaBold } from '@/lib/fonts'

export function UniversalDialog() {
  const {
    isOpen,
    title,
    message,
    variant,
    confirmText,
    cancelText,
    showCancel,
    isLoading,
    confirm,
    cancel,
  } = useDialogStore()

  const confirmBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        confirmBtnRef.current?.focus()
      }, 60)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        cancel()
      } else if (e.key === 'Enter' && !isLoading) {
        const active = document.activeElement
        if (active?.getAttribute('data-dialog-cancel') !== 'true') {
          e.preventDefault()
          confirm()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, isLoading, confirm, cancel])

  const getVariantConfig = (v: DialogVariant) => {
    switch (v) {
      case 'danger':
        return {
          icon: <AlertTriangle className="w-5.5 h-5.5 text-[#B02E29]" />,
          iconBg: 'bg-[#D94B45]/12 border border-[#D94B45]/25',
          confirmBtn: 'bg-[#D94B45] hover:bg-[#C03D37] text-white border border-[#B02E29]/30',
        }
      case 'error':
        return {
          icon: <AlertCircle className="w-5.5 h-5.5 text-[#B02E29]" />,
          iconBg: 'bg-[#D94B45]/12 border border-[#D94B45]/25',
          confirmBtn: 'bg-[#101817] hover:bg-[#1E2B28] text-[#D5E24A] border border-[#2A2720]',
        }
      case 'warning':
        return {
          icon: <AlertTriangle className="w-5.5 h-5.5 text-[#8F5306]" />,
          iconBg: 'bg-[#E99A35]/16 border border-[#E99A35]/30',
          confirmBtn: 'bg-[#8F5306] hover:bg-[#764405] text-white border border-[#8F5306]',
        }
      case 'success':
        return {
          icon: <CheckCircle2 className="w-5.5 h-5.5 text-[#1B6A47]" />,
          iconBg: 'bg-[#23865A]/12 border border-[#23865A]/25',
          confirmBtn: 'bg-[#D5E24A] hover:bg-[#C6D43B] text-[#1E2B28] border border-[#A3B197]',
        }
      case 'info':
      default:
        return {
          icon: <Info className="w-5.5 h-5.5 text-[#1E2B28]" />,
          iconBg: 'bg-[#EAF2EF] border border-[#A3B197]/60',
          confirmBtn: 'bg-[#D5E24A] hover:bg-[#C6D43B] text-[#1E2B28] border border-[#A3B197]',
        }
    }
  }

  const config = getVariantConfig(variant)

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="universal-dialog-title"
          aria-describedby="universal-dialog-description"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={cancel}
            className="fixed inset-0 bg-[#101817]/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md bg-white rounded-2xl shadow-[0_24px_64px_-16px_rgba(16,24,23,0.4)] border border-[#A3B197]/70 overflow-hidden z-10"
          >
            <button
              type="button"
              onClick={cancel}
              className="absolute top-4 right-4 text-[#52615B] hover:text-[#1E2B28] p-1.5 rounded-lg hover:bg-[#EAF2EF] transition-colors cursor-pointer"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="p-6">
              <div className="flex items-start gap-4">
                <div
                  className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center ${config.iconBg}`}
                >
                  {config.icon}
                </div>

                <div className="flex-1 min-w-0 pt-0.5 pr-5">
                  {title && (
                    <h3
                      id="universal-dialog-title"
                      className={`${microgrammaBold.className} text-base font-bold text-[#1E2B28] leading-snug`}
                    >
                      {title}
                    </h3>
                  )}
                  <div
                    id="universal-dialog-description"
                    className={`text-sm text-[#44534D] leading-relaxed break-words whitespace-pre-line ${
                      title ? 'mt-1.5' : 'mt-0'
                    }`}
                  >
                    {message}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-[#F6FAF8] border-t border-[#A3B197]/40">
              {showCancel && (
                <button
                  type="button"
                  data-dialog-cancel="true"
                  onClick={cancel}
                  disabled={isLoading}
                  className="h-10 px-4 rounded-xl text-sm font-semibold text-[#1E2B28] hover:bg-[#EAF2EF] border border-[#A3B197]/70 bg-white transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {cancelText}
                </button>
              )}

              <button
                ref={confirmBtnRef}
                type="button"
                onClick={confirm}
                disabled={isLoading}
                className={`h-10 px-5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] focus-visible:ring-offset-1 disabled:opacity-50 cursor-pointer ${config.confirmBtn}`}
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
