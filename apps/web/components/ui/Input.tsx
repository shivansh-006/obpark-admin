'use client'

import {
  forwardRef,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
  type SelectHTMLAttributes,
  type ReactNode,
} from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const CONTROL_BASE =
  'w-full bg-white text-[#1E2B28] placeholder:text-[#52615B]/75 border border-[#A3B197] rounded-xl text-sm leading-snug ' +
  'transition-[border-color,box-shadow,background-color] duration-150 ease-out ' +
  'focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/55 ' +
  'disabled:bg-[#EAF2EF]/75 disabled:text-[#52615B] disabled:cursor-not-allowed'

export const FieldLabel = ({
  children,
  htmlFor,
  required,
  className,
}: {
  children: ReactNode
  htmlFor?: string
  required?: boolean
  className?: string
}) => (
  <label
    htmlFor={htmlFor}
    className={cn('block text-[13px] font-semibold text-[#1E2B28] mb-1.5', className)}
  >
    {children}
    {required && <span className="text-[#D94B45] ml-0.5">*</span>}
  </label>
)

export const FieldHint = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn('text-xs text-[#52615B] mt-1', className)}>{children}</p>
)

export const FieldError = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p role="alert" className={cn('text-xs font-medium text-[#B02E29] mt-1', className)}>
    {children}
  </p>
)

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, hasError, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={cn(
        CONTROL_BASE,
        'h-10 px-3.5',
        hasError && 'border-[#D94B45] focus:border-[#D94B45] focus:ring-[#D94B45]/25',
        className
      )}
      {...props}
    />
  )
})

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, hasError, rows = 3, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        CONTROL_BASE,
        'px-3.5 py-2.5 resize-y min-h-[84px]',
        hasError && 'border-[#D94B45] focus:border-[#D94B45] focus:ring-[#D94B45]/25',
        className
      )}
      {...props}
    />
  )
})

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, hasError, children, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      className={cn(
        CONTROL_BASE,
        'h-10 px-3 pr-8 cursor-pointer',
        hasError && 'border-[#D94B45] focus:border-[#D94B45] focus:ring-[#D94B45]/25',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
})

export interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string
  onChange: (value: string) => void
  onClear?: () => void
  containerClassName?: string
}

export function SearchInput({
  value,
  onChange,
  onClear,
  placeholder = 'Search...',
  className,
  containerClassName,
  ...props
}: SearchInputProps) {
  return (
    <div className={cn('relative flex items-center', containerClassName)}>
      <Search className="absolute left-3 h-4 w-4 text-[#52615B] pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          CONTROL_BASE,
          'h-10 pl-9.5 pr-8 bg-[#F4F8F6] focus:bg-white shadow-[inset_0_1px_2px_rgba(16,24,23,0.04)]',
          className
        )}
        {...props}
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('')
            onClear?.()
          }}
          aria-label="Clear search"
          className="absolute right-2.5 p-1 rounded-md text-[#52615B] hover:text-[#1E2B28] hover:bg-[#EAF2EF] transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
