'use client'

import { useState } from 'react'
import {
  Users,
  BarChart3,
  UserCheck,
  Crown,
  Radio,
  ArrowRight,
  RefreshCw,
} from 'lucide-react'
import { KpiCard } from '@/components/ui/KpiCard'
import { microgrammaBold } from '@/lib/fonts'
import { CustomerTable } from '@/components/admin/customers/CustomerTable'
import { CustomerDetailPanel } from '@/components/admin/customers/CustomerDetailPanel'
import { CustomerMonthOverview } from '@/components/admin/customers/CustomerMonthOverview'
import { useCustomers } from '@/hooks/useCustomers'
import { Header } from '@/components/admin/layout/Header'
import type { Customer } from '@/components/admin/customers/types'

export default function CustomersPage() {
  const [, setDrawerOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'directory'>('overview')
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const { data: customers, isLoading, isFetching, refetch } = useCustomers()

  // Calculate high-level summary KPIs
  const totalCount = customers?.length ?? 0
  const activeCount = customers?.filter((c) => c.status === 'Active').length ?? 0
  const vipCount = customers?.filter((c) => c.status === 'VIP').length ?? 0

  return (
    <div className="min-h-screen bg-[#D0DDD4] flex flex-col">
      <Header
        title="Customers"
        onMenuClick={() => setDrawerOpen(true)}
      />

      <div className="p-4 sm:p-6 space-y-6 flex-1">
        {/* Page Top Header & Tab Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className={`${microgrammaBold.className} text-[1.375rem] font-bold text-[#2A2720] tracking-tight`}>
              Customer Hub
            </h2>
            <p className="text-xs text-[#78857F] font-medium mt-0.5">
              Monitor monthly registration trends, visitor analytics, and manage client profiles
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#A3B197] bg-white text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-60 transition-colors"
              title="Refresh customers directly from database"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              <span>{isFetching ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            {/* Two-Tab Switcher */}
            <div className="flex items-center bg-[#EAF2EF] border border-[#A3B197]/60 p-1.5 rounded-2xl text-xs font-semibold gap-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                activeTab === 'overview'
                  ? 'bg-[#101817] text-[#D5E24A] shadow-xs font-bold'
                  : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Customer Overview</span>
            </button>

            <button
              onClick={() => setActiveTab('directory')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                activeTab === 'directory'
                  ? 'bg-[#101817] text-[#D5E24A] shadow-xs font-bold'
                  : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Customers Directory</span>
              <span
                className={`text-[0.625rem] px-2 py-0.5 rounded-full font-bold font-mono ${
                  activeTab === 'directory'
                    ? 'bg-[#D5E24A] text-[#2A2720]'
                    : 'bg-white text-[#2A2720] border border-[#A3B197]/50'
                }`}
              >
                {isLoading ? '—' : totalCount}
              </span>
            </button>
          </div>
          </div>
        </div>

        {/* TAB 1: Customer Overview & Monthly Calendar Analytics */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Global Quick KPI Cards — fluid stretching with CSS Grid auto-fit */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
              <KpiCard
                title="Total Registered"
                value={totalCount}
                icon={Users}
                isLoading={isLoading}
                subtitle={<span className="text-[0.6875rem] text-[#23865A] font-semibold">All accounts</span>}
                action={
                  <button
                    onClick={() => setActiveTab('directory')}
                    className="text-[0.6875rem] text-[#2A2720] hover:underline font-semibold flex items-center gap-0.5"
                  >
                    View <ArrowRight className="h-3 w-3" />
                  </button>
                }
              />

              <KpiCard
                title="Active Users"
                value={activeCount}
                icon={UserCheck}
                isLoading={isLoading}
                subtitle={totalCount > 0 ? `${Math.round((activeCount / totalCount) * 100)}% verified rate` : '0%'}
              />

              <KpiCard
                title="VIP Members"
                value={vipCount}
                icon={Crown}
                variant="amber"
                isLoading={isLoading}
                subtitle="Frequent buyers"
              />

              <KpiCard
                title="Live Visitors"
                value={28}
                icon={Radio}
                variant="emerald"
                isLoading={isLoading}
                subtitle="Active now (Demo)"
              />
            </div>

            {/* Interactive Month Overview Component with Calendar Selector */}
            <CustomerMonthOverview
              customers={customers || []}
              isLoading={isLoading}
            />
          </div>
        )}

        {/* TAB 2: Customer Directory & Conditional Detail Panel */}
        {activeTab === 'directory' && (
          <div className="animate-in fade-in duration-200">
            {selectedCustomer ? (
              /* Split Layout: Customer Table + Open CustomerDetailPanel */
              <div className="flex flex-col xl:flex-row gap-6 items-start">
                <div className="flex-1 w-full min-w-0">
                  <CustomerTable
                    customers={customers || []}
                    isLoading={isLoading}
                    selectedId={selectedCustomer.id + selectedCustomer.name}
                    onSelect={setSelectedCustomer}
                    containerHeight="calc(100vh - 220px)"
                  />
                </div>

                {/* Opened Detail Panel with close (X) trigger */}
                <div className="w-full xl:w-96 shrink-0 sticky top-24 transition-all duration-300">
                  <CustomerDetailPanel
                    customer={selectedCustomer}
                    onClose={() => setSelectedCustomer(null)}
                  />
                </div>
              </div>
            ) : (
              /* Full Width Layout: Customer Table with maximum breathing room */
              <div className="w-full">
                <CustomerTable
                  customers={customers || []}
                  isLoading={isLoading}
                  selectedId={null}
                  onSelect={setSelectedCustomer}
                  containerHeight="calc(100vh - 220px)"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
