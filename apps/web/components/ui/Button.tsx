'use client'

import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export type ButtonVariant =
  | 'primary'
  | 'accent'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'success'

export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#101817] text-[#D5E24A] border border-[#2A2720] hover:bg-[#1E2B28] shadow-[0_1px_2px_rgba(16,24,23,0.18),inset_0_1px_0_rgba(255,255,255,0.08)]',
  accent:
    'bg-[#D5E24A] text-[#1E2B28] border border-[#A3B197]/70 hover:bg-[#C6D43B] shadow-[0_1px_2px_rgba(16,24,23,0.12),inset_0_1px_0_rgba(255,255,255,0.45)] font-bold',
  secondary:
    'bg-[#EAF2EF] text-[#1E2B28] border border-[#A3B197]/70 hover:bg-[#DCE8E3]',
  outline:
    'bg-white text-[#1E2B28] border border-[#A3B197] hover:bg-[#EAF2EF] hover:border-[#52615B]/55',
  ghost:
    'bg-transparent text-[#44534D] border border-transparent hover:bg-[#EAF2EF] hover:text-[#1E2B28]',
  danger:
    'bg-[#D94B45] text-white border border-[#B02E29]/40 hover:bg-[#C03D37] shadow-[0_1px_2px_rgba(176,46,41,0.2)]',
  success:
    'bg-[#23865A] text-white border border-[#1B6A47]/40 hover:bg-[#1C6D49] shadow-[0_1px_2px_rgba(27,106,71,0.2)]',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8.5 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
  icon: 'h-9 w-9 p-0 rounded-xl justify-center',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'outline',
    size = 'md',
    loading = false,
    disabled,
    className,
    children,
    type = 'button',
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold whitespace-nowrap select-none cursor-pointer',
        'transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:scale-[0.985]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D5E24A] focus-visible:ring-offset-1',
        'disabled:opacity-50 disabled:pointer-events-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
      {children}
    </button>
  )
})
