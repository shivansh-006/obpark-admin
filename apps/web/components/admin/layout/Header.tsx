'use client'

import { Search, Bell, Menu, X, ArrowRight, ShieldCheck, Command } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { microgrammaBold } from '@/lib/fonts'
import { ADMIN_NAV_ITEMS } from '@/lib/adminNav'
import { useAuthStore } from '@/store/auth.store'
import { useUIStore } from '@/store/ui.store'
import Link from 'next/link'
import Image from 'next/image'

interface HeaderProps {
  title: string
  onMenuClick?: () => void
}

export function Header({ title, onMenuClick }: HeaderProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const router = useRouter()
  const boxRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const user = useAuthStore((state) => state.user)
  const openMobileSidebar = useUIStore((state) => state.openMobileSidebar)

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'A'
  const userName = user?.name || 'Admin'

  // Handle clicking outside of search box in header
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Global Ctrl+K / Cmd+K shortcut to focus search
  useEffect(() => {
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  const results = useMemo(() => {
    if (!query.trim()) return []
    const q = query.toLowerCase()
    return ADMIN_NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(q))
  }, [query])

  useEffect(() => {
    setSelectedIndex(0)
  }, [results])

  function goTo(href: string) {
    router.push(href)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1 < results.length ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 >= 0 ? prev - 1 : results.length - 1))
    } else if (e.key === 'Enter' && results.length > 0) {
      goTo(results[selectedIndex]?.href || results[0].href)
    } else if (e.key === 'Escape') {
      setOpen(false)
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
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-[#A3B197]/40 shadow-[0_1px_8px_rgba(16,24,23,0.03)] transition-all">
      <div className="px-4 sm:px-6 lg:px-6 py-2 flex items-center justify-between gap-4">
        {/* Left Section: Mobile Menu Button & Title */}
        <div className="flex items-center gap-3 shrink-0 min-w-0">
          <button
            onClick={handleMenuToggle}
            aria-label="Open mobile menu"
            className="lg:hidden p-2 rounded-xl text-[#263431] hover:text-[#2A2720] hover:bg-[#EAF2EF] transition-colors focus:outline-none focus:ring-2 focus:ring-[#D5E24A]/40"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
              <span className={`text-[#2A2720] font-bold ${microgrammaBold.className} tracking-tight`}>{title}</span>
            </div>
          </div>
        </div>

        {/* Center Section: Global Command Search Bar */}
        <div ref={boxRef} className="hidden md:flex items-center flex-1 max-w-md lg:max-w-lg mx-4 relative">
          <div className="relative w-full group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78857F] group-focus-within:text-[#2A2720] transition-colors" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setOpen(true)
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={handleKeyDown}
              placeholder="Search actions, pages, orders..."
              className="w-full pl-10 pr-20 py-2 bg-[#EAF2EF]/40 border border-[#A3B197]/55 rounded-xl text-xs text-[#263431] placeholder:text-[#78857F] outline-none transition-all duration-200 focus:bg-white focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/35 shadow-xs"
            />
            {query ? (
              <button
                onClick={() => {
                  setQuery('')
                  setOpen(false)
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#78857F] hover:text-[#263431]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
                <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[0.625rem] font-mono text-[#263431] bg-[#EAF2EF] border border-[#A3B197]/60 rounded shadow-2xs font-bold">
                  ⌘K
                </kbd>
              </div>
            )}
          </div>

          {/* Search Dropdown Modal */}
          {open && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-[#A3B197]/50 rounded-2xl shadow-xl overflow-hidden z-30 animate-in fade-in-50 zoom-in-95 duration-150">
              {results.length > 0 ? (
                <div className="p-1.5 space-y-0.5">
                  <div className="px-3 py-1.5 text-[0.6875rem] font-semibold text-[#78857F] uppercase tracking-wider">
                    Quick Navigation
                  </div>
                  {results.map((item, index) => {
                    const isSelected = index === selectedIndex
                    return (
                      <button
                        key={item.href}
                        onClick={() => goTo(item.href)}
                        onMouseEnter={() => setSelectedIndex(index)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm transition-colors text-left ${isSelected
                          ? 'bg-[#101817] text-white shadow-xs'
                          : 'text-[#263431] hover:bg-[#EAF2EF]/70'
                          }`}
                      >
                        <div className="flex items-center gap-3">
                          <item.icon
                            className={`h-4 w-4 ${isSelected ? 'text-[#D5E24A]' : 'text-[#78857F]'
                              }`}
                          />
                          <span className="font-medium">{item.label}</span>
                        </div>
                        <span
                          className={`text-xs ${isSelected ? 'text-[#D0DDD4]' : 'text-[#78857F]'
                            }`}
                        >
                          {item.href}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : query.trim() ? (
                <div className="px-4 py-8 text-center text-sm text-[#78857F]">
                  <p>No matching page found for &ldquo;{query}&rdquo;</p>
                  <p className="text-xs text-[#78857F] mt-1">Try searching for orders, products, or customers</p>
                </div>
              ) : (
                <div className="p-3 text-xs text-[#78857F]">
                  <p className="px-2 py-1 font-medium text-[#263431]">Popular Shortcuts</p>
                  <div className="mt-1 space-y-1">
                    {ADMIN_NAV_ITEMS.slice(0, 4).map((item) => (
                      <button
                        key={item.href}
                        onClick={() => goTo(item.href)}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#263431] hover:bg-[#EAF2EF] text-left transition-colors"
                      >
                        <item.icon className="h-3.5 w-3.5 text-[#78857F]" />
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
