// apps/web/app/admin/adminrole/page.tsx
'use client'

import { useState } from 'react'
import { User, Users } from 'lucide-react'
import { Header } from '@/components/admin/layout/Header'
import { ProfileCard } from '@/components/admin/adminrole/ProfileCard'
import { ChangePasswordCard } from '@/components/admin/adminrole/ChangePasswordCard'
import { ProfileUpdateForm } from '@/components/admin/adminrole/ProfileUpdateForm'
import { AddAdminCard } from '@/components/admin/adminrole/AddAdminCard'
import { useProfile } from '@/hooks/useProfile'
import { microgrammaBold } from '@/lib/fonts'

const SUPER_ADMIN_ROLES = new Set(['SUPER_ADMIN', 'SUPER_ADMIN_OBPARK'])

export default function AdminRolePage() {
  const [, setDrawerOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [activeTab, setActiveTab] = useState<'profile' | 'admins'>('profile')
  const { data: profile, isLoading } = useProfile()

  const isSuperAdmin = Boolean(profile?.role && SUPER_ADMIN_ROLES.has(profile.role))

  return (
    <div className="min-h-screen bg-[#D0DDD4]">
      <Header
        title="Admin Profile"
        onMenuClick={() => setDrawerOpen(true)}
      />

      <div className="p-4 sm:p-6 space-y-6 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className={`font-bold text-xl text-[#2A2720] tracking-tight ${microgrammaBold.className}`}>
              {isSuperAdmin && activeTab === 'admins'
                ? 'Manage Admin Accounts'
                : 'Account Profile & Settings'}
            </h2>
            <p className="text-sm text-[#78857F] mt-1">
              {isSuperAdmin && activeTab === 'admins'
                ? 'Create new admin accounts, control login status, and manage console access.'
                : 'Manage your personal profile, contact information, and account security.'}
            </p>
          </div>

          {isSuperAdmin && (
            <div className="flex items-center bg-[#EAF2EF] border border-[#A3B197]/60 p-1.5 rounded-2xl text-xs font-semibold self-start sm:self-auto gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                  activeTab === 'profile'
                    ? 'bg-[#101817] text-[#D5E24A] shadow-xs font-bold'
                    : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
                }`}
              >
                <User className="h-4 w-4" />
                <span>My Profile</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('admins')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                  activeTab === 'admins'
                    ? 'bg-[#101817] text-[#D5E24A] shadow-xs font-bold'
                    : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Manage Admins</span>
              </button>
            </div>
          )}
        </div>

        {activeTab === 'admins' && isSuperAdmin ? (
          <div className="animate-in fade-in duration-200">
            <AddAdminCard currentUserRole={profile?.role} currentUserId={profile?.id} />
          </div>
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
