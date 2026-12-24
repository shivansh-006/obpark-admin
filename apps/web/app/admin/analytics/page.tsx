'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Header } from '@/components/admin/layout/Header'
import { microgrammaBold } from '@/lib/fonts'
import { KpiCard } from '@/components/ui/KpiCard'
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell } from 'recharts'
import { TrendingUp, ShoppingBag, Ticket, CreditCard, ArrowRight } from 'lucide-react'
import Link from 'next/link'

interface DashboardStats {
  totalOrders: number
  totalRevenue: number
  pendingOrders: number
  totalUsers: number
  recentOrders: any[]
}

interface Coupon {
  id: string
  isActive: boolean
  usedCount: number
  expiresAt?: string
}

const STATUS_COLOR: Record<string, string> = {
  DELIVERED: '#23865A',
  PENDING: '#E99A35',
  PROCESSING: '#2A2720',
  CANCELLED: '#D94B45',
}

const STATUS_LABEL: Record<string, string> = {
  DELIVERED: 'Delivered',
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  CANCELLED: 'Cancelled',
}

export default function AnalyticsPage() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => api.get<DashboardStats>('/admin/dashboard'),
  })

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['admin', 'products', 'top'],
    queryFn: () => api.get<{ products: any[] }>('/admin/products?limit=5'),
  })

  const { data: coupons, isLoading: couponsLoading } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: () => api.get<Coupon[]>('/coupons'),
  })

  const { data: revenueTrend, isLoading: trendLoading } = useQuery({
    queryKey: ['admin', 'analytics', 'revenue-trend'],
    queryFn: () => api.get<{ day: string; value: number }[]>('/admin/analytics/revenue-trend'),
  })

  const { data: statusBreakdown, isLoading: statusLoading } = useQuery({
    queryKey: ['admin', 'analytics', 'order-status-breakdown'],
    queryFn: () => api.get<{ name: string; value: number }[]>('/admin/analytics/order-status-breakdown'),
  })

  const activeCoupons = coupons?.filter((c) => c.isActive && (!c.expiresAt || new Date(c.expiresAt) > new Date())).length ?? 0
  const totalRedemptions = coupons?.reduce((sum, c) => sum + c.usedCount, 0) ?? 0

  const chartData = revenueTrend ?? []
  const statusData = (statusBreakdown ?? []).map((s) => ({
    name: STATUS_LABEL[s.name] ?? s.name,
    value: s.value,
    color: STATUS_COLOR[s.name] ?? '#839D92',
  }))
  const hasOrders = statusData.some((s) => s.value > 0)

  return (
    <div className="min-h-screen bg-[#D0DDD4]">
      <Header
        title="Analytics"
        onMenuClick={() => setDrawerOpen(true)}
      />

      <div className="p-6 space-y-6">
        {/* Top-level KPI rollup — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <KpiCard
            title="Total Revenue"
            value={`₹${(stats?.totalRevenue ?? 0).toLocaleString('en-IN')}`}
            icon={TrendingUp}
            isLoading={statsLoading}
            subtitle="All-time store volume"
          />
          <KpiCard
            title="Total Orders"
            value={stats?.totalOrders ?? 0}
            icon={ShoppingBag}
            isLoading={statsLoading}
            subtitle="Placed across channels"
          />
          <KpiCard
            title="Active Coupons"
            value={activeCoupons}
            icon={Ticket}
            variant="emerald"
            isLoading={couponsLoading}
            subtitle="Live promotions"
          />
          <KpiCard
            title="Coupon Redemptions"
            value={totalRedemptions}
            icon={CreditCard}
            variant="amber"
            isLoading={couponsLoading}
            subtitle="Discount usages"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Revenue trend — real, from AnalyticsService.getRevenueTrend */}
          <div className="lg:col-span-2 bg-white border border-[#A3B197]/60 rounded-2xl p-6 shadow-xs hover:border-[#2A2720]/30 transition-all">
            <div className="flex items-center justify-between mb-4">
              <h2 className={`${microgrammaBold.className} font-bold text-[1.125rem] text-[#2A2720]`}>Revenue Trend</h2>
              <Link href="/admin/orders" className="text-xs font-semibold text-[#2A2720] hover:underline flex items-center gap-1">
                View Orders <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <ResponsiveContainer width="100%" height={154}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="analyticsRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D5E24A" stopOpacity={0.65} />
                    <stop offset="100%" stopColor="#EAF2EF" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" axisLine={false} tickLine={false} fontSize={8} tick={{ fill: '#78857F' }} />
                <YAxis axisLine={false} tickLine={false} fontSize={8} tick={{ fill: '#78857F' }} tickFormatter={(v) => `${v / 1000}k`} />
                <Tooltip formatter={(v: any) => `₹${Number(v).toLocaleString('en-IN')}`} />
                <Area type="monotone" dataKey="value" stroke="#2A2720" fill="url(#analyticsRev)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
            {!trendLoading && chartData.every((d) => d.value === 0) && (
              <p className="text-xs text-[#78857F] text-center mt-2">No paid orders in the last 7 days yet</p>
            )}
          </div>

          {/* Order status breakdown — real, from AnalyticsService.getOrderStatusBreakdown */}
          <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-6 shadow-xs hover:border-[#2A2720]/30 transition-all">
            <div className="flex items-center justify-between mb-2">
              <h2 className={`${microgrammaBold.className} font-bold text-[1rem] text-[#2A2720]`}>Order Status</h2>
              <Link href="/admin/orders" className="text-xs font-semibold text-[#2A2720] hover:underline flex items-center gap-1">
                View <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {statusLoading ? (
              <div className="h-40 flex items-center justify-center text-sm text-[#78857F]">Loading...</div>
            ) : !hasOrders ? (
              <div className="h-40 flex items-center justify-center text-sm text-[#78857F]">No orders yet</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={112}>
                  <PieChart>
                    <Pie data={statusData} dataKey="value" innerRadius={28} outerRadius={46} paddingAngle={2}>
                      {statusData.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {statusData.map((s) => (
                    <div key={s.name} className="flex items-center gap-1.5 text-xs">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="text-[#263431]">{s.name} ({s.value}%)</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom row: Top products (real) + Coupon performance (real) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-6 shadow-xs hover:border-[#2A2720]/30 transition-all">
            <div className="flex items-center justify-between mb-4">
              <h2 className={`${microgrammaBold.className} font-bold text-[1.125rem] text-[#2A2720]`}>Top Products</h2>
              <Link href="/admin/products" className="text-xs font-semibold text-[#2A2720] hover:underline flex items-center gap-1">
                View Products <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {productsLoading ? (
                [...Array(5)].map((_, i) => <div key={i} className="h-10 bg-[#EAF2EF] rounded animate-pulse" />)
              ) : !productsData?.products?.length ? (
                <p className="text-sm text-[#78857F] text-center py-6">No products yet</p>
              ) : (
                productsData.products.slice(0, 5).map((p: any) => (
                  <div key={p.id} className="flex items-center gap-3 border-b border-[#A3B197]/30 pb-3 last:border-0">
                    <div className="h-9 w-9 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate text-[#263431]">{p.name}</p>
                      <p className="text-xs text-[#78857F] font-mono">SKU: {p.sku}</p>
                    </div>
                    <p className="text-sm font-bold text-[#2A2720] font-mono">₹{Number(p.basePrice).toLocaleString('en-IN')}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-6 shadow-xs hover:border-[#2A2720]/30 transition-all">
            <div className="flex items-center justify-between mb-4">
              <h2 className={`${microgrammaBold.className} font-bold text-[1.125rem] text-[#2A2720]`}>Coupon Performance</h2>
              <Link href="/admin/coupons" className="text-xs font-semibold text-[#2A2720] hover:underline flex items-center gap-1">
                View Coupons <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            {couponsLoading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-10 bg-[#EAF2EF] rounded animate-pulse" />)}</div>
            ) : !coupons?.length ? (
              <p className="text-sm text-[#78857F] text-center py-6">No coupons created yet</p>
            ) : (
              <div className="space-y-3">
                {coupons.slice(0, 5).map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between border-b border-[#A3B197]/30 pb-3 last:border-0">
                    <div>
                      <p className="text-sm font-mono font-bold text-[#2A2720]">{c.code}</p>
                      <p className="text-xs text-[#78857F]">{c.usedCount} redemption{c.usedCount !== 1 ? 's' : ''}</p>
                    </div>
                    <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${c.isActive ? 'bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197]' : 'bg-[#EAF2EF] text-[#78857F]'}`}>
                      {c.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}