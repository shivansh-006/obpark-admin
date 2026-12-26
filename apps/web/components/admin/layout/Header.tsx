'use client'

import { Search, Menu, X, ArrowUpRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { microgrammaBold } from '@/lib/fonts'
import { ADMIN_NAV_ITEMS } from '@/lib/adminNav'
import { useAuthStore } from '@/store/auth.store'
import { useUIStore } from '@/store/ui.store'

interface HeaderProps {
  title: string
  onMenuClick?: () => void
}

export function Header({ title, onMenuClick }: HeaderProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const router = useRouter()
  const boxRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const mobileInputRef = useRef<HTMLInputElement>(null)

  const user = useAuthStore((state) => state.user)
  const openMobileSidebar = useUIStore((state) => state.openMobileSidebar)

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'A'
  const userName = user?.name || 'Admin'

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (window.innerWidth < 768) {
          setMobileSearchOpen(true)
          setTimeout(() => mobileInputRef.current?.focus(), 40)
        } else {
          inputRef.current?.focus()
          setOpen(true)
        }
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  const results = useMemo(() => {
    if (!query.trim()) return ADMIN_NAV_ITEMS.slice(0, 6)
    const q = query.toLowerCase()
    return ADMIN_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.href.toLowerCase().includes(q)
    )
  }, [query])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  function goTo(href: string) {
    router.push(href)
    setQuery('')
    setOpen(false)
    setMobileSearchOpen(false)
    inputRef.current?.blur()
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1 < results.length ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : Math.max(0, results.length - 1)))
    } else if (e.key === 'Enter' && results.length > 0) {
      goTo(results[selectedIndex]?.href || results[0].href)
    } else if (e.key === 'Escape') {
      setOpen(false)
      setMobileSearchOpen(false)
      inputRef.current?.blur()
    }
  }

  function handleMenuToggle() {
    if (onMenuClick) {
      onMenuClick()
    }
    openMobileSidebar()
  }

  return (
    <>
      <header className="sticky top-0 z-20 obpark-header-glass border-b border-white/80">
        <div className="px-4 sm:px-6 lg:px-7 h-16 flex items-center justify-between gap-3 sm:gap-4">
          {/* Left: Mobile Menu + Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleMenuToggle}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-xl text-[#1E2B28] hover:bg-white/80 border border-transparent hover:border-[#A3B197]/45 transition-colors cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p
                className={`${microgrammaBold.className} text-[15px] sm:text-base font-bold text-[#1E2B28] tracking-tight truncate`}
              >
                {title}
              </p>
            </div>
          </div>

          {/* Center: Desktop Global Command Search */}
          <div
            ref={boxRef}
            className="hidden md:flex items-center flex-1 max-w-md lg:max-w-lg mx-2 relative"
          >
            <div className="relative w-full group">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#52615B] group-focus-within:text-[#101817] transition-colors pointer-events-none" />
              <input
                ref={inputRef}
                role="combobox"
                aria-expanded={open}
                aria-controls="obpark-cmd-list"
                aria-label="Quick navigation search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setOpen(true)
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={handleKeyDown}
                placeholder="Jump to orders, vendors, payouts, settings..."
                className="w-full h-10 pl-10 pr-18 bg-white/62 backdrop-blur-md border border-white/80 ring-1 ring-[#101817]/[0.06] rounded-xl text-[13.5px] text-[#1E2B28] placeholder:text-[#52615B]/85 outline-none transition-[background-color,border-color,box-shadow] duration-150 focus:bg-white/90 focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/55 shadow-[inset_0_1px_2px_rgba(16,24,23,0.04)]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setOpen(false)
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#52615B] hover:text-[#1E2B28] hover:bg-[#EAF2EF] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                  <kbd className="inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-[#44534D] bg-[#EAF2EF] border border-[#A3B197]/65 rounded-md shadow-[0_1px_0_rgba(16,24,23,0.08)] font-semibold">
                    ⌘K
                  </kbd>
                </div>
              )}
            </div>

            <AnimatePresence>
              {open && (
                <motion.div
                  id="obpark-cmd-list"
                  role="listbox"
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute top-full left-0 right-0 mt-2 bg-white/78 backdrop-blur-2xl backdrop-saturate-180 border border-white/90 rounded-2xl shadow-[0_20px_50px_-18px_rgba(16,24,23,0.32),inset_0_1px_0_rgba(255,255,255,0.95)] overflow-hidden z-40"
                >
                  {results.length > 0 ? (
                    <div className="p-2 space-y-0.5">
                      <p className="px-3 py-1.5 text-[11px] font-bold text-[#52615B] uppercase tracking-[0.06em]">
                        {query.trim() ? 'Matching Pages' : 'Quick Navigation'}
                      </p>
                      {results.map((item, index) => {
                        const isSelected = index === selectedIndex
                        return (
                          <button
                            key={item.href}
                            role="option"
                            aria-selected={isSelected}
                            type="button"
                            onClick={() => goTo(item.href)}
                            onMouseEnter={() => setSelectedIndex(index)}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-colors text-left cursor-pointer ${
                              isSelected
                                ? 'bg-[#101817] text-white'
                                : 'text-[#1E2B28] hover:bg-[#EAF2EF]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <item.icon
                                className={`h-4 w-4 shrink-0 ${
                                  isSelected ? 'text-[#D5E24A]' : 'text-[#52615B]'
                                }`}
                              />
                              <span className="font-medium truncate">{item.label}</span>
                            </div>
                            <span
                              className={`text-xs font-mono shrink-0 flex items-center gap-1 ${
                                isSelected ? 'text-[#D0DDD4]' : 'text-[#52615B]'
                              }`}
                            >
                              {item.href}
                              {isSelected && <ArrowUpRight className="h-3.5 w-3.5 text-[#D5E24A]" />}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="px-4 py-8 text-center">
                      <p className="text-sm font-medium text-[#1E2B28]">
                        No matching page for &ldquo;{query}&rdquo;
                      </p>
                      <p className="text-xs text-[#52615B] mt-1">
                        Try searching for orders, products, vendors, payouts, or support.
                      </p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Mobile Search Trigger + Profile Chip */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(true)
                setTimeout(() => mobileInputRef.current?.focus(), 40)
              }}
              aria-label="Open quick search"
              className="md:hidden h-9 w-9 rounded-xl bg-white/80 border border-[#A3B197]/60 text-[#1E2B28] flex items-center justify-center hover:bg-white transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              href="/admin/adminrole"
              className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-white/80 border border-[#A3B197]/60 hover:bg-white hover:border-[#2A2720]/40 transition-colors"
              title="Open admin profile"
            >
              <span className="h-7 w-7 rounded-full bg-[#101817] text-[#D5E24A] text-xs font-bold flex items-center justify-center">
                {userInitial}
              </span>
              <span className="text-[13px] font-semibold text-[#1E2B28] max-w-[120px] truncate">
                {userName}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Command Search Overlay */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex items-start justify-center p-4 pt-16">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSearchOpen(false)}
              className="fixed inset-0 bg-[#101817]/55 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-md bg-white/86 backdrop-blur-2xl backdrop-saturate-150 rounded-2xl border border-white/85 shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-[#A3B197]/40">
                <Search className="h-4.5 w-4.5 text-[#52615B] shrink-0" />
                <input
                  ref={mobileInputRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Search pages..."
                  className="flex-1 bg-transparent text-sm text-[#1E2B28] placeholder:text-[#52615B] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen(false)}
                  aria-label="Close search"
                  className="p-1.5 rounded-lg text-[#52615B] hover:bg-[#EAF2EF]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-2 max-h-[60vh] overflow-y-auto space-y-0.5">
                {results.length > 0 ? (
                  results.map((item) => (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => goTo(item.href)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[#1E2B28] hover:bg-[#EAF2EF] text-left"
                    >
                      <item.icon className="h-4 w-4 text-[#52615B] shrink-0" />
                      <span className="flex-1 truncate">{item.label}</span>
                      <span className="text-xs font-mono text-[#52615B]">{item.href}</span>
                    </button>
                  ))
                ) : (
                  <p className="py-6 text-center text-sm text-[#52615B]">No matching pages found.</p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  )
}
