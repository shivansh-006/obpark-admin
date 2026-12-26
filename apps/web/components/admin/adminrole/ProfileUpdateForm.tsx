'use client'

import { useState, useEffect, useRef } from 'react'
import { Upload, Trash2, Pencil, Check, X, Loader2, User, Camera } from 'lucide-react'
import { useUpdateProfile } from '@/hooks/useProfile'
import type { AdminProfile } from './types'
import { microgrammaBold } from '@/lib/fonts'
import { useAuthStore } from '@/store/auth.store'
import { dialog } from '@/lib/dialog'
import { api } from '@/lib/api'
import { getFullImageUrl } from '@/lib/utils'

interface ProfileUpdateFormProps {
  profile?: AdminProfile
  isEditing?: boolean
  setIsEditing?: (editing: boolean) => void
}

export function ProfileUpdateForm({ profile, isEditing, setIsEditing }: ProfileUpdateFormProps) {
  const [internalEditing, setInternalEditing] = useState(false)
  const editing = isEditing !== undefined ? isEditing : internalEditing
  const setEditing = (val: boolean) => {
    if (setIsEditing) setIsEditing(val)
    setInternalEditing(val)
  }

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    dob: '',
    location: '',
    bio: '',
  })

  const [profileImage, setProfileImage] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const updateProfile = useUpdateProfile()

  useEffect(() => {
    if (profile) {
      setForm({
        firstName: profile.firstName ?? '',
        lastName: profile.lastName ?? '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        dob: profile.dob ?? '',
        location: profile.location ?? '',
        bio: profile.bio ?? '',
      })
      setProfileImage(profile.avatarUrl ?? null)
    }
  }, [profile])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      dialog.alert({
        title: 'Invalid File',
        message: 'Please choose a valid image file (PNG, JPG, WebP, etc.).',
        variant: 'warning',
      })
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      dialog.alert({
        title: 'File Too Large',
        message: 'Profile image size must not exceed 5MB.',
        variant: 'warning',
      })
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const data = await api.post<{ url: string }>(
        '/admin/media/upload?folder=profile',
        formData,
      )
      setProfileImage(data.url)
      dialog.alert({
        title: 'Image Uploaded',
        message: 'Profile picture uploaded. Click "Save Changes" to apply.',
        variant: 'info',
      })
    } catch (err: any) {
      dialog.alert({
        title: 'Upload Failed',
        message: err?.message || 'Could not upload photo. Please check your network and try again.',
        variant: 'error',
      })
    } finally {
      setUploading(false)
    }
  }

  const handleDeleteImage = () => {
    setProfileImage(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleCancel = () => {
    if (profile) {
      setForm({
        firstName: profile.firstName ?? '',
        lastName: profile.lastName ?? '',
        phone: profile.phone ?? '',
        email: profile.email ?? '',
        dob: profile.dob ?? '',
        location: profile.location ?? '',
        bio: profile.bio ?? '',
      })
      setProfileImage(profile.avatarUrl ?? null)
    }
    setEditing(false)
  }

  const handleSave = () => {
    const fullName = [form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(' ')

    updateProfile.mutate(
      {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim(),
        dob: form.dob,
        location: form.location.trim(),
        avatarUrl: profileImage || undefined,
        bio: form.bio.trim(),
      },
      {
        onSuccess: () => {
          setEditing(false)
          if (fullName) {
            useAuthStore.getState().updateUser({
              name: fullName,
            })
          }
          dialog.alert({
            title: 'Profile Updated',
            message: 'Your profile details have been saved successfully.',
            variant: 'success',
          })
        },
        onError: (err: any) => {
          const errMsg = err?.response?.data?.message || err?.message || 'Failed to save changes.'
          dialog.alert({
            title: 'Save Failed',
            message: Array.isArray(errMsg) ? errMsg.join('\n') : errMsg,
            variant: 'error',
          })
        },
      }
    )
  }

  const getInitials = () => {
    const f = form.firstName?.[0] || ''
    const l = form.lastName?.[0] || ''
    return (f + l).toUpperCase() || 'AD'
  }

  return (
    <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 space-y-6 shadow-xs hover:border-[#2A2720]/30 transition-colors">
      <div className="flex items-center justify-between border-b border-[#A3B197]/40 pb-4">
        <div>
          <h3 className={`font-bold text-[#2A2720] ${microgrammaBold.className}`}>
            Personal Information
          </h3>
          <p className="text-xs text-[#52615B] mt-0.5">
            Update your account details, contact info, and profile photo.
          </p>
        </div>
        <button
          onClick={() => (editing ? handleCancel() : setEditing(true))}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#A3B197] bg-[#EAF2EF] hover:bg-[#D5E24A]/40 text-xs font-semibold text-[#2A2720] transition-colors shadow-2xs"
        >
          {editing ? (
            <>
              <X className="h-3.5 w-3.5" /> Cancel
            </>
          ) : (
            <>
              <Pencil className="h-3.5 w-3.5" /> Edit Profile
            </>
          )}
        </button>
      </div>

      {/* Avatar Section */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-[#EAF2EF]/70 border border-[#A3B197]/50">
        <div className="relative shrink-0">
          <div className="w-16 h-16 rounded-full bg-[#EAF2EF] overflow-hidden border border-[#A3B197]">
            {uploading ? (
              <div className="w-full h-full flex items-center justify-center bg-[#EAF2EF]">
                <Loader2 className="h-6 w-6 animate-spin text-[#2A2720]" />
              </div>
            ) : profileImage ? (
              <img
                src={getFullImageUrl(profileImage)}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-[#101817] text-[#D5E24A] flex items-center justify-center">
                <User className="w-7 h-7" />
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              if (!editing) setEditing(true)
              fileInputRef.current?.click()
            }}
            title="Upload Photo"
            aria-label="Upload profile photo"
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] border-2 border-white flex items-center justify-center shadow-2xs transition-colors disabled:opacity-50"
          >
            <Camera className="w-3 h-3" />
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!editing || uploading}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] font-bold disabled:opacity-50 transition-colors"
          >
            {uploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading...
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" /> Upload Photo
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!editing || !profileImage || uploading}
            onClick={handleDeleteImage}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A3B197] text-xs text-[#263431] hover:bg-white disabled:opacity-40 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </button>
          <span className="text-[11px] text-[#52615B] block sm:inline ml-1">
            PNG, JPG or WebP up to 5MB
          </span>
        </div>
      </div>

      {/* Profile Form Fields */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-semibold text-[#263431] mb-1.5 block">First Name</label>
          <input
            value={form.firstName}
            onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            disabled={!editing}
            placeholder="First name"
            className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] disabled:bg-[#EAF2EF]/60 disabled:text-[#52615B] transition-colors"
          />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Last Name</label>
          <input
            value={form.lastName}
            onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            disabled={!editing}
            placeholder="Last name"
            className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] disabled:bg-[#EAF2EF]/60 disabled:text-[#52615B] transition-colors"
          />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Phone Number</label>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            disabled={!editing}
            placeholder="+91 98765 43210"
            className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] disabled:bg-[#EAF2EF]/60 disabled:text-[#52615B] transition-colors"
          />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#263431] mb-1.5 block">E-mail Address</label>
          <input
            type="email"
            value={form.email}
            readOnly
            disabled
            aria-readonly="true"
            title="Login email cannot be changed from Profile"
            placeholder="admin@obpark.in"
            className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#52615B] bg-[#EAF2EF]/60 cursor-not-allowed outline-none"
          />
          <p className="text-xs text-[#52615B] mt-1">Login identifier (read-only).</p>
        </div>
        <div>
          <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Date of Birth</label>
          <input
            type="date"
            value={form.dob}
            onChange={(e) => setForm({ ...form, dob: e.target.value })}
            disabled={!editing}
            className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] disabled:bg-[#EAF2EF]/60 disabled:text-[#52615B] transition-colors"
          />
        </div>
        <div>
          <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Location / City</label>
          <input
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            disabled={!editing}
            placeholder="e.g. New Delhi, India"
            className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] disabled:bg-[#EAF2EF]/60 disabled:text-[#52615B] transition-colors"
          />
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold text-[#263431] mb-1.5 block">About / Biography</label>
        <textarea
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          disabled={!editing}
          rows={3}
          placeholder="Brief description about your role, responsibilities, or background..."
          className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A] resize-none disabled:bg-[#EAF2EF]/60 disabled:text-[#52615B] transition-colors"
        />
      </div>

      {editing && (
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={handleSave}
            disabled={updateProfile.isPending || uploading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] disabled:opacity-50 transition-colors shadow-xs"
          >
            {updateProfile.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Check className="h-4 w-4" /> Save Changes
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={updateProfile.isPending}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#263431] border border-[#A3B197] bg-[#EAF2EF] hover:bg-[#D0DDD4]/50 transition-colors"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
