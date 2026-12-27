'use client'

import { useState } from 'react'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import { microgrammaBold } from '@/lib/fonts'
import { CustomerTable } from '@/components/admin/customers/CustomerTable'
import { CustomerDetailPanel } from '@/components/admin/customers/CustomerDetailPanel'
import { CustomerMonthOverview } from '@/components/admin/customers/CustomerMonthOverview'
import { useCustomers } from '@/hooks/useCustomers'
import type { Customer } from '@/components/admin/customers/types'
import {
  Users,
  BarChart3,
  UserCheck,
  Crown,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react'

export default function CustomersPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'directory'>('overview')
  const [segment, setSegment] = useState<'all' | 'web' | 'app' | 'crew'>('all')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const { data: customers, isLoading, isFetching, refetch } = useCustomers()

  const allCustomers = customers ?? []
  const webCustomers = allCustomers.filter((c) => c.isWebCustomer)
  const appCustomers = allCustomers.filter((c) => c.isAppCustomer)
  const crewCustomers = allCustomers.filter((c) => c.role === 'DRIVER' || c.role === 'MECHANIC')
  const visibleCustomers =
    segment === 'web'
      ? webCustomers
      : segment === 'app'
      ? appCustomers
      : segment === 'crew'
      ? crewCustomers
      : allCustomers

  const totalCount = allCustomers.length
  const activeCount = allCustomers.filter((c) => c.status === 'Active').length
  const vipCount = allCustomers.filter((c) => c.status === 'VIP').length

  return (
    <div className="min-h-screen flex flex-col">
      <Header title="Customers" />

      <div className="p-4 sm:p-6 lg:p-7 space-y-6 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className={`${microgrammaBold.className} text-xl font-bold text-[#1E2B28] tracking-tight`}>
              Customer Hub
            </h2>
            <p className="text-[13px] text-[#52615B] mt-1">
              Monitor monthly registration cohorts and manage verified customer profiles
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
            <Button
              variant="outline"
              size="sm"
              className="h-10"
              onClick={() => refetch()}
              disabled={isFetching}
              title="Refresh customers directly from database"
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
            </Button>

            <Tabs
              layoutId="customers-tabs"
              value={activeTab}
              onChange={(v) => setActiveTab(v)}
              options={[
                { id: 'overview', label: 'Customer Overview', icon: <BarChart3 className="h-4 w-4" /> },
                {
                  id: 'directory',
                  label: 'Directory',
                  icon: <Users className="h-4 w-4" />,
                  count: isLoading ? undefined : totalCount,
                },
              ]}
            />
          </div>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Real API-backed KPI row (demo Live Visitors card removed) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <KpiCard
                title="Total Registered"
                value={totalCount.toLocaleString('en-IN')}
                icon={Users}
                variant="dark"
                isLoading={isLoading}
                subtitle={`App: ${appCustomers.length} · Web: ${webCustomers.length} · Crew: ${crewCustomers.length}`}
                action={
                  <button
                    type="button"
                    onClick={() => setActiveTab('directory')}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#D5E24A] hover:underline cursor-pointer"
                  >
                    Directory <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                }
              />

              <KpiCard
                title="Active Accounts"
                value={activeCount.toLocaleString('en-IN')}
                icon={UserCheck}
                variant="emerald"
                isLoading={isLoading}
                subtitle={totalCount > 0 ? `${Math.round((activeCount / totalCount) * 100)}% active share` : 'No accounts yet'}
              />

              <KpiCard
                title="VIP Members"
                value={vipCount.toLocaleString('en-IN')}
                icon={Crown}
                variant="amber"
                isLoading={isLoading}
                subtitle="High-value repeat buyers"
              />
            </div>

            <CustomerMonthOverview customers={customers || []} isLoading={isLoading} />
          </div>
        )}

        {activeTab === 'directory' && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { id: 'all' as const, label: 'All', count: totalCount },
                { id: 'web' as const, label: 'Web Customers', count: webCustomers.length },
                { id: 'app' as const, label: 'App Customers', count: appCustomers.length },
                { id: 'crew' as const, label: 'Drivers & Mechanics', count: crewCustomers.length },
              ].map((pill) => {
                const active = segment === pill.id
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setSegment(pill.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#114F4D] bg-[#114F4D] text-white'
                        : 'border-[#A3B197]/60 bg-white/80 text-[#33413C] hover:bg-[#EAF2EF]'
                    }`}
                  >
                    <span>{pill.label}</span>
                    <span className={`tabular-nums ${active ? 'text-[#D5E24A]' : 'text-[#52615B]'}`}>
                      {pill.count}
                    </span>
                  </button>
                )
              })}
            </div>
            {selectedCustomer ? (
              <div className="flex flex-col xl:flex-row gap-5 items-start">
                <div className="flex-1 w-full min-w-0">
                  <CustomerTable
                    customers={visibleCustomers}
                    isLoading={isLoading}
                    selectedId={selectedCustomer.id + selectedCustomer.name}
                    onSelect={setSelectedCustomer}
                    containerHeight="calc(100vh - 280px)"
                  />
                </div>
                <div className="w-full xl:w-96 shrink-0 xl:sticky xl:top-20">
                  <CustomerDetailPanel
                    customer={selectedCustomer}
                    onClose={() => setSelectedCustomer(null)}
                  />
                </div>
              </div>
            ) : (
              <div className="w-full">
                <CustomerTable
                  customers={visibleCustomers}
                  isLoading={isLoading}
                  selectedId={null}
                  onSelect={setSelectedCustomer}
                  containerHeight="calc(100vh - 280px)"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
