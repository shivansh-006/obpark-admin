import { api, refreshSessionSingleFlight } from './api'

interface LoginPayload {
  email: string
  password: string
}

export interface AuthUser {
  id: string
  email: string
  name: string
  role: string
}

interface AuthResponse {
  user: AuthUser
  accessToken: string
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  return api.post<AuthResponse>('/auth/login', payload)
}

export async function refreshSession(): Promise<AuthResponse> {
  return refreshSessionSingleFlight()
}

export async function logoutUser(): Promise<void> {
  await api.post('/auth/logout')
}
