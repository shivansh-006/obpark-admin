'use client'

import { Pencil, Copy, Check, ShieldCheck, Mail, Phone, MapPin, User, Camera } from 'lucide-react'
import { useState } from 'react'
import type { AdminProfile } from './types'
import { microgrammaBold } from '@/lib/fonts'
import { dialog } from '@/lib/dialog'
import { getFullImageUrl } from '@/lib/utils'

interface ProfileCardProps {
  profile?: AdminProfile
  isLoading: boolean
  onEdit?: () => void
}

export function ProfileCard({ profile, isLoading, onEdit }: ProfileCardProps) {
  const [copied, setCopied] = useState(false)

  const handleCopyEmail = () => {
    if (!profile?.email) return
    navigator.clipboard.writeText(profile.email)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    dialog.alert({
      title: 'Copied to Clipboard',
      message: `Email "${profile.email}" copied to clipboard.`,
      variant: 'info',
    })
  }

  const formatRole = (role?: string) => {
    if (!role) return 'Administrator'
    return role
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase())
  }

  const getInitials = () => {
    const first = profile?.firstName?.[0] || ''
    const last = profile?.lastName?.[0] || ''
    const fallback = profile?.email?.[0]?.toUpperCase() || 'A'
    return (first + last).toUpperCase() || fallback
  }

  const fullName = [profile?.firstName, profile?.lastName].filter(Boolean).join(' ') || 'Admin User'

  return (
    <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 shadow-xs hover:border-[#2A2720]/30 transition-colors">
      <div className="flex items-center justify-between mb-5">
        <h3 className={`text-base font-bold text-[#2A2720] ${microgrammaBold.className}`}>
          Profile Overview
        </h3>
        <div className="flex items-center gap-1.5 text-[#52615B]">
          {onEdit && (
            <button
              onClick={onEdit}
              title="Edit Profile"
              className="p-1.5 rounded-xl hover:bg-[#EAF2EF] hover:text-[#2A2720] transition-colors"
              aria-label="Edit profile"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={handleCopyEmail}
            title="Copy Email"
            className="p-1.5 rounded-xl hover:bg-[#EAF2EF] hover:text-[#2A2720] transition-colors"
            aria-label="Copy email"
          >
            {copied ? <Check className="h-4 w-4 text-[#23865A]" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="w-20 h-20 rounded-full bg-[#EAF2EF] mx-auto" />
          <div className="h-4 bg-[#EAF2EF] rounded w-1/2 mx-auto" />
          <div className="h-3 bg-[#EAF2EF] rounded w-2/3 mx-auto" />
        </div>
      ) : (
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3.5">
            {profile?.avatarUrl ? (
              <img
                src={getFullImageUrl(profile.avatarUrl)}
                alt={fullName}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-full object-cover border-2 border-[#A3B197] shadow-xs"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[#101817] text-[#D5E24A] flex items-center justify-center ring-4 ring-[#D5E24A]/35 shadow-xs">
                <User className="w-9 h-9" />
              </div>
            )}
            {onEdit ? (
              <button
                type="button"
                onClick={onEdit}
                title="Change Profile Photo"
                aria-label="Change Profile Photo"
                className="absolute -bottom-0.5 -right-0.5 w-7 h-7 bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] border-2 border-white rounded-full shadow-2xs flex items-center justify-center transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span
                className="absolute bottom-0 right-0 w-4 h-4 bg-[#23865A] border-2 border-white rounded-full shadow-2xs"
                title="Active Account"
              />
            )}
          </div>

          <h4 className="text-base font-bold text-[#2A2720] font-michroma">{fullName}</h4>
          <p className="text-xs text-[#52615B] mb-3 flex items-center gap-1">
            <Mail className="h-3 w-3" />
            {profile?.email || 'No email provided'}
          </p>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197] mb-4">
            <ShieldCheck className="h-3.5 w-3.5 text-[#2A2720]" />
            <span>{formatRole(profile?.role)}</span>
          </div>

          <div className="w-full border-t border-[#A3B197]/40 pt-4 space-y-2 text-xs text-[#263431] text-left">
            <div className="flex items-center justify-between">
              <span className="text-[#52615B] flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> Phone
              </span>
              <span className="font-medium text-[#263431]">{profile?.phone || 'Not set'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#52615B] flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> Location
              </span>
              <span className="font-medium text-[#263431]">{profile?.location || 'Not set'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
