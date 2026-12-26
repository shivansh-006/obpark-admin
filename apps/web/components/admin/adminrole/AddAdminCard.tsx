'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus, Loader2, CheckCircle2, AlertCircle, Shield, Users, Trash2, Power } from 'lucide-react'
import { api } from '@/lib/api'
import { microgrammaBold } from '@/lib/fonts'
import { dialog } from '@/lib/dialog'
import { toast } from '@/lib/toast'

interface AdminAccount {
  id: string
  email: string
  name: string
  role: string
  isActive?: boolean
  createdAt?: string
}

interface RegisterResponse {
  user: AdminAccount
  message: string
}

interface AddAdminCardProps {
  currentUserRole?: string
  currentUserId?: string
}

const SUPER_ADMIN_ROLES = new Set(['SUPER_ADMIN', 'SUPER_ADMIN_OBPARK'])

export function AddAdminCard({ currentUserRole, currentUserId }: AddAdminCardProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const canCreateAdmin = Boolean(currentUserRole && SUPER_ADMIN_ROLES.has(currentUserRole))

  const { data: adminsData, isLoading: adminsLoading } = useQuery<{ admins: AdminAccount[] }>({
    queryKey: ['admin', 'list'],
    queryFn: () => api.get<{ admins: AdminAccount[] }>('/auth/admins'),
  })

  const registerAdmin = useMutation({
    mutationFn: (payload: { name: string; email: string; password: string }) =>
      api.post<RegisterResponse>('/auth/register', payload),
    onSuccess: (res) => {
      setName('')
      setEmail('')
      setPassword('')
      queryClient.invalidateQueries({ queryKey: ['admin', 'list'] })
      const msg = res?.message || 'Admin account created successfully.'
      toast.success(msg)
      setFeedback({ type: 'success', text: msg })
      setTimeout(() => setFeedback(null), 4000)
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to create admin account.',
      })
    },
  })

  const deleteAdmin = useMutation({
    mutationFn: async (id: string) => {
      setDeletingId(id)
      return api.delete<{ success: boolean; message?: string }>(`/auth/admins/${id}`)
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'list'] })
      const msg = res?.message || 'Admin account deleted successfully.'
      toast.success(msg)
      setFeedback({ type: 'success', text: msg })
      setTimeout(() => setFeedback(null), 4000)
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to delete admin account.',
      })
    },
    onSettled: () => setDeletingId(null),
  })

  const toggleStatus = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      setTogglingId(id)
      return api.patch<{ admin: AdminAccount; message?: string }>(
        `/auth/admins/${id}/status`,
        { isActive },
      )
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'list'] })
      const msg = res?.message || 'Admin status updated successfully.'
      toast.success(msg)
      setFeedback({ type: 'success', text: msg })
      setTimeout(() => setFeedback(null), 4000)
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to update admin status.',
      })
    },
    onSettled: () => setTogglingId(null),
  })

  const handleDelete = async (admin: AdminAccount) => {
    if (admin.id === currentUserId) return
    const ok = await dialog.confirm({
      title: 'Delete Admin Account',
      message: `Delete admin account "${admin.name || admin.email}"? This action cannot be undone.`,
      confirmText: 'Delete Admin',
      cancelText: 'Cancel',
      variant: 'danger',
    })
    if (!ok) return
    setFeedback(null)
    deleteAdmin.mutate(admin.id)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    registerAdmin.mutate({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    })
  }

  const admins = adminsData?.admins ?? []

  return (
    <div className="space-y-6">
      {canCreateAdmin && (
        <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#101817] text-[#D5E24A] flex items-center justify-center shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-sm font-bold text-[#2A2720] ${microgrammaBold.className}`}>
                Create Admin Account
              </h3>
              <p className="text-xs text-[#52615B]">
                Provision a new OBPark administrator with console access.
              </p>
            </div>
          </div>

          {feedback && (
            <div
              className={`flex items-center gap-2 p-3 rounded-xl text-xs border ${
                feedback.type === 'success'
                  ? 'bg-[#23865A]/12 border-[#23865A]/30 text-[#23865A]'
                  : 'bg-[#D94B45]/12 border-[#D94B45]/30 text-[#D94B45]'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#263431] mb-1">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263431] mb-1">Email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin2@obpark.in"
                className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#263431] mb-1">
                Temp Password (min 6)
              </label>
              <input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50"
              />
            </div>
            <div className="sm:col-span-3 flex justify-end pt-1">
              <button
                type="submit"
                disabled={registerAdmin.isPending}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#101817] text-[#D5E24A] hover:bg-[#2A2720] transition-colors disabled:opacity-60"
              >
                {registerAdmin.isPending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                {registerAdmin.isPending ? 'Creating...' : 'Create Admin'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF2EF] text-[#2A2720] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className={`text-sm font-bold text-[#2A2720] ${microgrammaBold.className}`}>
                Admin Accounts
              </h3>
              <p className="text-xs text-[#52615B]">
                Active administrators with console access.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#52615B]">
            {admins.length} {admins.length === 1 ? 'account' : 'accounts'}
          </span>
        </div>

        {adminsLoading ? (
          <div className="text-xs text-[#52615B] py-4">Loading admin accounts...</div>
        ) : admins.length === 0 ? (
          <div className="text-xs text-[#52615B] py-4">No admin accounts found.</div>
        ) : (
          <div className="divide-y divide-[#A3B197]/30 border border-[#A3B197]/40 rounded-xl overflow-hidden">
            {admins.map((admin) => (
              <div
                key={admin.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-white hover:bg-[#EAF2EF]/40 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#2A2720] truncate">
                    {admin.name || 'Admin User'}
                  </p>
                  <p className="text-xs text-[#52615B] truncate">{admin.email}</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 flex-wrap justify-end">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      admin.isActive === false
                        ? 'bg-[#D94B45]/10 text-[#D94B45] border-[#D94B45]/30'
                        : 'bg-[#23865A]/10 text-[#23865A] border-[#23865A]/30'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        admin.isActive === false ? 'bg-[#D94B45]' : 'bg-[#23865A]'
                      }`}
                    />
                    {admin.isActive === false ? 'Inactive' : 'Active'}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197]">
                    <Shield className="w-3 h-3" />
                    {admin.role}
                  </span>
                  {admin.createdAt && (
                    <span className="text-[11px] text-[#52615B]">
                      {new Date(admin.createdAt).toLocaleDateString('en-IN')}
                    </span>
                  )}
                  {canCreateAdmin && admin.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={() =>
                        toggleStatus.mutate({
                          id: admin.id,
                          isActive: admin.isActive === false,
                        })
                      }
                      disabled={togglingId === admin.id}
                      title={
                        admin.isActive === false
                          ? 'Activate admin (allow login)'
                          : 'Deactivate admin (block login)'
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-50 cursor-pointer ${
                        admin.isActive === false
                          ? 'text-[#1B6A47] hover:bg-[#23865A]/10 border-[#23865A]/30'
                          : 'text-[#8F5306] hover:bg-[#E99A35]/12 border-[#E99A35]/35'
                      }`}
                    >
                      {togglingId === admin.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Power className="w-3 h-3" />
                      )}
                      {admin.isActive === false ? 'Activate' : 'Deactivate'}
                    </button>
                  )}
                  {canCreateAdmin && admin.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => handleDelete(admin)}
                      disabled={deletingId === admin.id}
                      title="Delete admin account"
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#D94B45] hover:bg-[#D94B45]/10 border border-[#D94B45]/30 transition-colors disabled:opacity-50"
                    >
                      {deletingId === admin.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Trash2 className="w-3 h-3" />
                      )}
                      Delete
                    </button>
                  )}
                  {admin.id === currentUserId && (
                    <span className="text-xs font-semibold text-[#52615B] px-2.5 py-0.5 rounded-full bg-[#EAF2EF]">
                      You
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
