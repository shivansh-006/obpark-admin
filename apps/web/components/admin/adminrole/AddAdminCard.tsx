'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { UserPlus, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { microgrammaBold } from '@/lib/fonts'

interface RegisterResponse {
  user: { id: string; email: string; name: string; role: string }
  message: string
}

export function AddAdminCard() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const registerAdmin = useMutation({
    mutationFn: (payload: { name: string; email: string; password: string }) =>
      api.post<RegisterResponse>('/auth/register', payload),
    onSuccess: (res) => {
      setName('')
      setEmail('')
      setPassword('')
      setFeedback({
        type: 'success',
        text: res?.message || 'Admin account created successfully.',
      })
      setTimeout(() => setFeedback(null), 4000)
    },
    onError: (err: any) => {
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to create admin account.',
      })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    registerAdmin.mutate({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    })
  }

  return (
    <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-6 shadow-xs space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-xl bg-[#101817] text-[#D5E24A] flex items-center justify-center shrink-0">
          <UserPlus className="w-4 h-4" />
        </div>
        <div>
          <h3 className={`text-sm font-bold text-[#2A2720] ${microgrammaBold.className}`}>
            Create Admin Account
          </h3>
          <p className="text-xs text-[#78857F]">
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
  )
}
