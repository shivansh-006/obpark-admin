// apps/web/app/admin/settings/page.tsx
'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Header } from '@/components/admin/layout/Header'
import { api } from '@/lib/api'
import { microgrammaBold } from '@/lib/fonts'
import { Settings, CheckCircle2, Save } from 'lucide-react'

interface HealthResponse {
  status: string
  timestamp: string
}

export default function SettingsPage() {
  const [saved, setSaved] = useState(false)
  const {
    data: health,
    isLoading: healthLoading,
    isError: healthError,
    refetch: recheckHealth,
  } = useQuery<HealthResponse>({
    queryKey: ['api', 'health'],
    queryFn: () => api.get<HealthResponse>('/health'),
    refetchInterval: 30000,
    retry: 1,
  })
  const [form, setForm] = useState({
    storeName: 'OBPARK INC',
    supportEmail: 'orders@obpark.in',
    defaultCourier: 'Delhivery Express',
    currency: 'INR (₹)',
    gstEnabled: true,
    emailAlerts: true,
  })

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="min-h-screen">
      <Header title="Settings" />
      <div className="p-4 sm:p-6 w-full max-w-3xl space-y-6">
        <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#101817] border border-[#2A2720] text-[#D5E24A] flex items-center justify-center shrink-0">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h2 className={`${microgrammaBold.className} text-xl font-bold text-[#1E2B28]`}>
                System &amp; Operations Settings
              </h2>
              <p className="text-[13px] text-[#52615B] mt-0.5">
                Local preview configuration — changes are stored in session state only and do not overwrite server defaults.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => recheckHealth()}
            title={health?.timestamp ? `Last checked: ${new Date(health.timestamp).toLocaleTimeString('en-IN')}` : 'Click to recheck API health'}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border shrink-0 transition-colors ${
              healthLoading
                ? 'bg-[#EAF2EF] border-[#A3B197] text-[#52615B]'
                : healthError || health?.status !== 'ok'
                ? 'bg-[#D94B45]/12 border-[#D94B45]/30 text-[#D94B45]'
                : 'bg-[#23865A]/12 border-[#23865A]/30 text-[#23865A]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                healthLoading
                  ? 'bg-[#78857F] animate-pulse'
                  : healthError || health?.status !== 'ok'
                  ? 'bg-[#D94B45]'
                  : 'bg-[#23865A]'
              }`}
            />
            {healthLoading
              ? 'Checking API...'
              : healthError || health?.status !== 'ok'
              ? 'API Offline'
              : 'API Online'}
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 shadow-xs space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[13px] font-semibold text-[#1E2B28] mb-1.5">
                Store Name
              </label>
              <input
                value={form.storeName}
                onChange={(e) => setForm((p) => ({ ...p, storeName: e.target.value }))}
                className="w-full h-10 px-3.5 text-sm text-[#1E2B28] border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/55"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1E2B28] mb-1.5">
                Support Email
              </label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm((p) => ({ ...p, supportEmail: e.target.value }))}
                className="w-full h-10 px-3.5 text-sm text-[#1E2B28] border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/55"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1E2B28] mb-1.5">
                Default Courier
              </label>
              <select
                value={form.defaultCourier}
                onChange={(e) => setForm((p) => ({ ...p, defaultCourier: e.target.value }))}
                className="w-full h-10 px-3.5 text-sm text-[#1E2B28] border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/55"
              >
                <option value="Delhivery Express">Delhivery Express</option>
                <option value="BlueDart Air">BlueDart Air</option>
                <option value="DTDC Surface">DTDC Surface</option>
              </select>
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-[#1E2B28] mb-1.5">
                Currency
              </label>
              <input
                value={form.currency}
                disabled
                className="w-full h-10 px-3.5 text-sm text-[#52615B] bg-[#EAF2EF]/75 border border-[#A3B197]/60 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#A3B197]/40">
            <label className="flex items-center gap-2.5 text-xs text-[#263431] cursor-pointer">
              <input
                type="checkbox"
                checked={form.gstEnabled}
                onChange={(e) => setForm((p) => ({ ...p, gstEnabled: e.target.checked }))}
                className="rounded accent-[#2A2720]"
              />
              Enable GST tax calculations on invoices
            </label>
            <label className="flex items-center gap-2.5 text-xs text-[#263431] cursor-pointer">
              <input
                type="checkbox"
                checked={form.emailAlerts}
                onChange={(e) => setForm((p) => ({ ...p, emailAlerts: e.target.checked }))}
                className="rounded accent-[#2A2720]"
              />
              Send email alerts for new orders & returns
            </label>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#A3B197]/40">
            {saved ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#23865A]">
                <CheckCircle2 className="w-4 h-4" />
                Settings saved (Demo mode)
              </span>
            ) : (
              <span className="text-xs text-[#52615B]">Local demo state</span>
            )}
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#101817] text-[#D5E24A] rounded-xl hover:bg-[#2A2720] transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
