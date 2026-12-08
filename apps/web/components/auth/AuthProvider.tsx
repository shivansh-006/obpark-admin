'use client'
import { useEffect } from 'react'
import { useAuthStore } from '@/store/auth.store'
import { refreshSessionSingleFlight } from '@/lib/api'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setAuth, clearAuth, setHydrated } = useAuthStore()

  useEffect(() => {
    const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
    if (pathname === '/login' || pathname.startsWith('/dispatch')) {
      setHydrated(true)
      return
    }

    refreshSessionSingleFlight()
      .then((res) => {
        if (res?.user && res?.accessToken) {
          setAuth(res.user, res.accessToken)
        }
      })
      .catch(() => {
        const currentToken = useAuthStore.getState().accessToken
        if (!currentToken) {
          clearAuth()
        }
      })
      .finally(() => {
        setHydrated(true)
      })
  }, [setAuth, clearAuth, setHydrated])

  return <>{children}</>
}
