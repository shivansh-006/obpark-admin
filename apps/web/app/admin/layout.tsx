'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { Sidebar } from '@/components/admin/layout/Sidebar'
import { useAuthStore, ALLOWED_OBPARK_ROLES } from '@/store/auth.store'
import { useUIStore } from '@/store/ui.store'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isHydrated = useAuthStore((state) => state.isHydrated)
  const user = useAuthStore((state) => state.user)
  const clearAuth = useAuthStore((state) => state.clearAuth)
  const isMobileSidebarOpen = useUIStore((state) => state.isMobileSidebarOpen)
  const closeMobileSidebar = useUIStore((state) => state.closeMobileSidebar)

  useEffect(() => {
    if (!isHydrated) return

    if (!isAuthenticated) {
      window.location.href = '/login'
      return
    }

    if (user?.role && !ALLOWED_OBPARK_ROLES.includes(user.role)) {
      clearAuth()
      window.location.href = '/login?unauthorized=1'
    }
  }, [isHydrated, isAuthenticated, user, clearAuth])

  // Escape-key & scroll lock for mobile drawer
  useEffect(() => {
    if (!isMobileSidebarOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMobileSidebar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isMobileSidebarOpen, closeMobileSidebar])

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#D0DDD4]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#2A2720] border-t-[#D5E24A]" />
          <p className="text-xs font-medium text-[#1E2B28]">Loading dashboard…</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <div className="flex min-h-screen obpark-shell-bg text-[#1E2B28]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[260px] xl:w-[272px] lg:shrink-0 sticky top-0 h-screen z-30">
        <Sidebar />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden flex"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={closeMobileSidebar}
              className="fixed inset-0 bg-[#101817]/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 h-full w-[284px] max-w-[86vw] bg-white shadow-2xl"
            >
              <button
                type="button"
                onClick={closeMobileSidebar}
                aria-label="Close navigation menu"
                className="absolute right-3 top-3.5 p-2 rounded-xl text-[#52615B] hover:text-[#1E2B28] hover:bg-[#EAF2EF] transition-colors z-20 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
              <Sidebar onNavigate={closeMobileSidebar} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Column */}
      <div className="flex flex-1 flex-col min-w-0">
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  )
}
