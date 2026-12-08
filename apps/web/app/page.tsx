import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { hasValidAdminSession } from '@/lib/session-middleware'

export default async function HomePage() {
  const cookieStore = await cookies()
  const hasSession = await hasValidAdminSession(cookieStore)

  if (hasSession) {
    redirect('/admin')
  }
  redirect('/login')
}
