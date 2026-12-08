import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PlatformRole =
  | 'CUSTOMER'
  | 'DRIVER'
  | 'MECHANIC'
  | 'ADMIN_OBCREW'
  | 'ADMIN_OBPARK'
  | 'SUPER_ADMIN_OBCREW'
  | 'SUPER_ADMIN_OBPARK'
  | 'SUPER_ADMIN'
  | 'VENDOR';

export const ALLOWED_OBPARK_ROLES: readonly string[] = [
  'ADMIN_OBPARK',
  'SUPER_ADMIN_OBPARK',
  'SUPER_ADMIN',
];

interface User {
  id: string
  email: string
  name: string
  role: PlatformRole | string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  isHydrated: boolean
  setAuth: (user: User, accessToken: string) => void
  clearAuth: () => void
  setHydrated: (value: boolean) => void
  updateUser: (partial: Partial<User>) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isHydrated: false,

      setAuth: (user, accessToken) => {
        set({ user, accessToken, isAuthenticated: true })
      },

      clearAuth: () => {
        set({ user: null, accessToken: null, isAuthenticated: false })
      },

      setHydrated: (value) => set({ isHydrated: value }),

      updateUser: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        })),
    }),
    {
      name: 'obrive-auth',
      partialize: (state) => ({
        user: state.user,
      }),
    },
  ),
)
