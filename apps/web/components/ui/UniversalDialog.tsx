'use client'

import React, { useEffect, useRef } from 'react'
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

  // Auto focus confirm button when dialog opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        confirmBtnRef.current?.focus()
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // Lock body scroll and handle keyboard events (Escape to close, Enter to confirm)
  useEffect(() => {
    if (!isOpen) return

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        cancel()
      } else if (e.key === 'Enter' && !isLoading) {
        // Only trigger confirm if active element is not cancel button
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

  if (!isOpen) return null

  const getVariantConfig = (v: DialogVariant) => {
    switch (v) {
      case 'danger':
        return {
          icon: <AlertTriangle className="w-6 h-6 text-[#D94B45]" />,
          iconBg: 'bg-[#D94B45]/10 ring-8 ring-[#D94B45]/5',
          confirmBtn: 'bg-[#D94B45] hover:bg-[#C03D37] text-white shadow-xs focus:ring-[#D94B45]',
          titleColor: 'text-[#263431]',
        }
      case 'error':
        return {
          icon: <AlertCircle className="w-6 h-6 text-[#D94B45]" />,
          iconBg: 'bg-[#D94B45]/10 ring-8 ring-[#D94B45]/5',
          confirmBtn: 'bg-[#2A2720] hover:bg-[#101817] text-[#D5E24A] shadow-xs focus:ring-[#2A2720]',
          titleColor: 'text-[#263431]',
        }
      case 'warning':
        return {
          icon: <AlertTriangle className="w-6 h-6 text-[#E99A35]" />,
          iconBg: 'bg-[#E99A35]/12 ring-8 ring-[#E99A35]/5',
          confirmBtn: 'bg-[#E99A35] hover:bg-[#D48828] text-white shadow-xs focus:ring-[#E99A35]',
          titleColor: 'text-[#263431]',
        }
      case 'success':
        return {
          icon: <CheckCircle2 className="w-6 h-6 text-[#23865A]" />,
          iconBg: 'bg-[#23865A]/12 ring-8 ring-[#23865A]/5',
          confirmBtn: 'bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] shadow-xs focus:ring-[#2A2720]',
          titleColor: 'text-[#263431]',
        }
      case 'info':
      default:
        return {
          icon: <Info className="w-6 h-6 text-[#2A2720]" />,
          iconBg: 'bg-[#EAF2EF] ring-8 ring-[#EAF2EF]/60',
          confirmBtn: 'bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] shadow-xs focus:ring-[#2A2720]',
          titleColor: 'text-[#263431]',
        }
    }
  }

  const config = getVariantConfig(variant)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="universal-dialog-title"
      aria-describedby="universal-dialog-description"
      className="fixed inset-0 z-9999 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        onClick={cancel}
        className="fixed inset-0 bg-[#101817]/65 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      {/* Dialog Box Panel */}
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#A3B197]/60 overflow-hidden z-10 transition-all animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          type="button"
          onClick={cancel}
          className="absolute top-4 right-4 text-[#78857F] hover:text-[#263431] p-1.5 rounded-lg hover:bg-[#EAF2EF] transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6">
          <div className="flex items-start gap-4">
            {/* Variant Icon */}
            <div
              className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${config.iconBg}`}
            >
              {config.icon}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0 pt-0.5">
              {title && (
                <h3
                  id="universal-dialog-title"
                  className={`${microgrammaBold.className} text-base sm:text-lg font-bold ${config.titleColor} leading-tight`}
                >
                  {title}
                </h3>
              )}
              <div
                id="universal-dialog-description"
                className={`text-sm text-[#78857F] leading-relaxed break-words whitespace-pre-line ${
                  title ? 'mt-2' : 'mt-0'
                }`}
              >
                {message}
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-[#EAF2EF]/70 border-t border-[#A3B197]/40">
          {showCancel && (
            <button
              type="button"
              data-dialog-cancel="true"
              onClick={cancel}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#263431] hover:bg-[#EAF2EF] border border-[#A3B197]/60 bg-white transition-colors disabled:opacity-50"
            >
              {cancelText}
            </button>
          )}

          <button
            ref={confirmBtnRef}
            type="button"
            onClick={confirm}
            disabled={isLoading}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all focus:outline-hidden focus:ring-2 focus:ring-offset-2 disabled:opacity-50 ${config.confirmBtn}`}
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
