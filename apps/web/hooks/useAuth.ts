import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useAuthStore, ALLOWED_OBPARK_ROLES } from '@/store/auth.store'

interface AuthResponse {
  user: { id: string; email: string; name: string; role: string }
  accessToken: string
}

export function useLogin(options?: { onSuccess?: (data: AuthResponse) => void }) {
  const setAuth = useAuthStore((s) => s.setAuth)
  const router = useRouter()

  return useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const res = await api.post<AuthResponse>('/auth/login', data)
      const userRole = res.user?.role
      if (!userRole || !ALLOWED_OBPARK_ROLES.includes(userRole)) {
        throw new Error(
          `Access Denied: Your account role (${userRole || 'UNKNOWN'}) is not authorized for the ObPark Admin Portal. If you belong to ObCrew, please sign in through the ObCrew Operations Portal.`
        )
      }
      return res
    },
    onSuccess: (res) => {
      setAuth(res.user, res.accessToken)
      if (options?.onSuccess) {
        options.onSuccess(res)
      } else {
        router.push('/admin')
      }
    },
  })
}

export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const router = useRouter()

  return async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      // ignore network errors on logout, clear local state regardless
    }
    clearAuth()
    router.push('/login')
  }
}
