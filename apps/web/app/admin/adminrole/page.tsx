// apps/web/app/admin/adminrole/page.tsx
'use client'

import { useState } from 'react'
import { User, Users } from 'lucide-react'
import { Header } from '@/components/admin/layout/Header'
import { ProfileCard } from '@/components/admin/adminrole/ProfileCard'
import { ChangePasswordCard } from '@/components/admin/adminrole/ChangePasswordCard'
import { ProfileUpdateForm } from '@/components/admin/adminrole/ProfileUpdateForm'
import { AddAdminCard } from '@/components/admin/adminrole/AddAdminCard'
import { Tabs } from '@/components/ui/Tabs'
import { useProfile } from '@/hooks/useProfile'
import { microgrammaBold } from '@/lib/fonts'

const SUPER_ADMIN_ROLES = new Set(['SUPER_ADMIN', 'SUPER_ADMIN_OBPARK'])

export default function AdminRolePage() {
  const [isEditing, setIsEditing] = useState(false)
  const [activeTab, setActiveTab] = useState<'profile' | 'admins'>('profile')
  const { data: profile, isLoading } = useProfile()

  const isSuperAdmin = Boolean(profile?.role && SUPER_ADMIN_ROLES.has(profile.role))

  return (
    <div className="min-h-screen">
      <Header title="Admin Profile" />

      <div className="p-4 sm:p-6 lg:p-7 space-y-6 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className={`font-bold text-xl text-[#1E2B28] tracking-tight ${microgrammaBold.className}`}>
              {isSuperAdmin && activeTab === 'admins'
                ? 'Manage Admin Accounts'
                : 'Account Profile & Settings'}
            </h2>
            <p className="text-[13px] text-[#52615B] mt-1">
              {isSuperAdmin && activeTab === 'admins'
                ? 'Create new admin accounts, control login status, and manage console access.'
                : 'Manage your personal profile, contact information, and account security.'}
            </p>
          </div>

          {isSuperAdmin && (
            <Tabs
              layoutId="adminrole-tabs"
              value={activeTab}
              onChange={(v) => setActiveTab(v)}
              options={[
                { id: 'profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
                { id: 'admins', label: 'Manage Admins', icon: <Users className="h-4 w-4" /> },
              ]}
            />
          )}
        </div>

        {activeTab === 'admins' && isSuperAdmin ? (
          <AddAdminCard currentUserRole={profile?.role} currentUserId={profile?.id} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="space-y-6">
              <ProfileCard
                profile={profile}
                isLoading={isLoading}
                onEdit={() => setIsEditing(true)}
              />
              <ChangePasswordCard />
            </div>
            <div className="lg:col-span-2 space-y-6">
              <ProfileUpdateForm
                profile={profile}
                isEditing={isEditing}
                setIsEditing={setIsEditing}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
