import { useAuthStore } from '@/store/auth.store'

export function getBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '')
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname.includes('obpark.in')) {
      return 'https://admin-api.obpark.in'
    }
  }
  if (process.env.NODE_ENV === 'production') {
    return 'https://admin-api.obpark.in'
  }
  return 'http://localhost:3055'
}

interface RefreshAuthResponse {
  user: { id: string; email: string; name: string; role: string }
  accessToken: string
}

let refreshPromise: Promise<RefreshAuthResponse> | null = null

async function runWithCrossTabRefreshLock<T>(fn: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks?.request) {
    return navigator.locks.request('obpark-auth-refresh', fn)
  }
  return fn()
}

export async function refreshSessionSingleFlight(): Promise<RefreshAuthResponse> {
  if (!refreshPromise) {
    refreshPromise = runWithCrossTabRefreshLock(async () => {
      const session = await request<RefreshAuthResponse>(
        '/auth/refresh',
        { method: 'POST' },
        false,
      )
      if (!session?.user || !session?.accessToken) {
        throw new Error('Invalid refresh response')
      }
      useAuthStore.getState().setAuth(session.user, session.accessToken)
      return session
    }).finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

async function parseResponseBody<T>(res: Response): Promise<T> {
  if (res.status === 204 || res.status === 205 || res.headers.get('content-length') === '0') {
    return undefined as T
  }
  const contentType = res.headers.get('content-type') || ''
  if (contentType && !contentType.toLowerCase().includes('application/json')) {
    if (typeof res.text === 'function') {
      return (await res.text()) as unknown as T
    }
    return undefined as T
  }
  if (typeof res.text === 'function') {
    const text = await res.text()
    return (text ? JSON.parse(text) : undefined) as T
  }
  return res.json()
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  retryOnUnauthorized = true,
): Promise<T> {
  const token = useAuthStore.getState().accessToken
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData

  const headers = new Headers(options.headers)
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'XMLHttpRequest')
  }
  if (isFormData) {
    headers.delete('Content-Type')
  } else if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const baseUrl = getBaseUrl()
  const res = await fetch(`${baseUrl}${cleanEndpoint}`, {
    ...options,
    credentials: 'include',
    ...(options.method === 'GET' && !options.cache ? { cache: 'no-store' as RequestCache } : {}),
    headers,
  })

  if (
    res.status === 401 &&
    retryOnUnauthorized &&
    !cleanEndpoint.startsWith('/auth/')
  ) {
    try {
      await refreshSessionSingleFlight()
      return request<T>(endpoint, options, false)
    } catch (err: any) {
      const status = err?.status
      // Only force logout on real authentication rejection (401/403),
      // not on transient network hiccups or 5xx backend restarts.
      if (status === 401 || status === 403 || err?.message === 'Invalid refresh response') {
        useAuthStore.getState().clearAuth()
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
          const currentPath = window.location.pathname + window.location.search
          window.location.href = `/login?session_expired=true&next=${encodeURIComponent(currentPath)}`
        }
        throw new Error('Session expired')
      }
      throw err
    }
  }

  if (!res.ok) {
    const contentType = res.headers.get('content-type') || ''
    const error = contentType.toLowerCase().includes('application/json')
      ? await res.json().catch(() => ({ message: 'Request failed' }))
      : { message: 'Request failed' }
    const apiErr: any = new Error(error.message || 'Request failed')
    apiErr.status = res.status
    throw apiErr
  }

  return parseResponseBody<T>(res)
}

export const api = {
  post: <T>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, {
      method: 'POST',
      ...(body !== undefined && {
        body:
          typeof FormData !== 'undefined' && body instanceof FormData
            ? body
            : JSON.stringify(body),
      }),
    }),
  get: <T>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),
  patch: <T>(endpoint: string, body: unknown) =>
    request<T>(endpoint, {
      method: 'PATCH',
      body:
        typeof FormData !== 'undefined' && body instanceof FormData
          ? body
          : JSON.stringify(body),
    }),
  delete: <T>(endpoint: string) =>
    request<T>(endpoint, { method: 'DELETE' }),
}
