'use client'

import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { CHART_THEME } from '@/lib/theme'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { TrendingUp, ShoppingBag, Ticket, CreditCard, ArrowUpRight, PieChart as PieIcon } from 'lucide-react'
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
  code?: string
  isActive: boolean
  usedCount: number
  expiresAt?: string
}

const STATUS_COLOR: Record<string, string> = {
  DELIVERED: '#23865A',
  CONFIRMED: '#C6D43B',
  SHIPPED: '#839D92',
  PARTIALLY_SHIPPED: '#3B6D8C',
  PENDING: '#E99A35',
  PROCESSING: '#101817',
  CANCELLED: '#D94B45',
  REFUNDED: '#52615B',
}

const STATUS_LABEL: Record<string, string> = {
  DELIVERED: 'Delivered',
  CONFIRMED: 'Confirmed',
  SHIPPED: 'Shipped',
  PARTIALLY_SHIPPED: 'Partially Shipped',
  PENDING: 'Pending',
  PROCESSING: 'Processing',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
}

export default function AnalyticsPage() {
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

  const activeCoupons =
    coupons?.filter((c) => c.isActive && (!c.expiresAt || new Date(c.expiresAt) > new Date())).length ?? 0
  const totalRedemptions = coupons?.reduce((sum, c) => sum + c.usedCount, 0) ?? 0

  const chartData = revenueTrend ?? []
  const statusData = (statusBreakdown ?? []).map((s) => ({
    name: STATUS_LABEL[s.name] ?? s.name,
    value: s.value,
    color: STATUS_COLOR[s.name] ?? '#839D92',
  }))
  const hasOrders = statusData.some((s) => s.value > 0)

  return (
    <div className="min-h-screen">
      <Header title="Analytics" />

      <div className="p-4 sm:p-6 lg:p-7 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            title="Total Revenue"
            value={`₹${(stats?.totalRevenue ?? 0).toLocaleString('en-IN')}`}
            icon={TrendingUp}
            variant="dark"
            isLoading={statsLoading}
            subtitle="All-time store volume"
          />
          <KpiCard
            title="Total Orders"
            value={(stats?.totalOrders ?? 0).toLocaleString('en-IN')}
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

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <Card padding="lg" className="xl:col-span-2 min-w-0">
            <CardHeader className="mb-5">
              <div>
                <CardTitle display>Revenue Trend</CardTitle>
                <CardDescription>Daily paid order revenue</CardDescription>
              </div>
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E2B28] px-3 py-1.5 rounded-full bg-[#EAF2EF] border border-[#A3B197]/55 hover:bg-[#D5E24A]/45 transition-colors"
              >
                View Orders <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            {trendLoading ? (
              <div className="h-72 rounded-xl bg-[#F4F8F6] animate-pulse" />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -6, bottom: 0 }}>
                    <defs>
                      <linearGradient id="analyticsRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#D5E24A" stopOpacity={0.62} />
                        <stop offset="100%" stopColor="#EAF2EF" stopOpacity={0.04} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_THEME.gridStroke} />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      fontSize={CHART_THEME.axisFontSize}
                      tick={{ fill: CHART_THEME.axisStroke }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      fontSize={CHART_THEME.axisFontSize}
                      tick={{ fill: CHART_THEME.axisStroke }}
                      tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                    />
                    <Tooltip
                      contentStyle={CHART_THEME.tooltipStyle}
                      formatter={(v: any) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Revenue']}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#101817"
                      fill="url(#analyticsRev)"
                      strokeWidth={2.25}
                      activeDot={{ r: 5, fill: '#D5E24A', stroke: '#101817', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}

            {!trendLoading && chartData.every((d) => d.value === 0) && (
              <p className="text-[13px] text-[#52615B] text-center mt-2">
                No paid orders in the selected period yet.
              </p>
            )}
          </Card>

          <Card padding="lg" className="flex flex-col">
            <CardHeader className="mb-3">
              <div>
                <CardTitle display>Order Status</CardTitle>
                <CardDescription>Distribution by fulfillment stage</CardDescription>
              </div>
              <Link
                href="/admin/orders"
                className="text-xs font-semibold text-[#1E2B28] hover:underline inline-flex items-center gap-0.5"
              >
                Orders <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            {statusLoading ? (
              <div className="h-56 rounded-xl bg-[#F4F8F6] animate-pulse my-auto" />
            ) : !hasOrders ? (
              <EmptyState
                icon={<PieIcon className="h-5 w-5" />}
                title="No orders yet"
                description="Status breakdown populates as orders come in."
                className="my-auto py-8"
              />
            ) : (
              <div className="flex-1 flex flex-col justify-between">
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {statusData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={CHART_THEME.tooltipStyle}
                        formatter={(v: any, name: any) => [`${v}%`, name]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-[#A3B197]/35">
                  {statusData.map((s) => (
                    <div
                      key={s.name}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#F4F8F6] text-xs"
                    >
                      <span className="flex items-center gap-2 text-[#1E2B28] font-medium truncate">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: s.color }}
                        />
                        {s.name}
                      </span>
                      <span className="font-mono font-bold text-[#1E2B28] tabular-nums shrink-0">
                        {s.value}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <Card padding="lg">
            <CardHeader className="mb-4">
              <div>
                <CardTitle display>Top Products</CardTitle>
                <CardDescription>Catalog items featured in store analytics</CardDescription>
              </div>
              <Link
                href="/admin/products"
                className="text-xs font-semibold text-[#1E2B28] hover:underline inline-flex items-center gap-1"
              >
                View Products <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            <div className="space-y-2.5">
              {productsLoading ? (
                [...Array(5)].map((_, i) => (
                  <div key={i} className="h-14 bg-[#EAF2EF] rounded-xl animate-pulse" />
                ))
              ) : !productsData?.products?.length ? (
                <EmptyState title="No products yet" description="Add products to see analytics here." />
              ) : (
                productsData.products.slice(0, 5).map((p: any) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-3 rounded-xl border border-[#A3B197]/35 bg-[#F8FBF9]"
                  >
                    <div className="h-10 w-10 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 flex items-center justify-center text-xs font-bold text-[#1E2B28] shrink-0">
                      {p.name ? String(p.name).slice(0, 2).toUpperCase() : 'PR'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate text-[#1E2B28]">{p.name}</p>
                      <p className="text-xs text-[#52615B] font-mono">SKU: {p.sku || '—'}</p>
                    </div>
                    <p className="text-sm font-bold text-[#1E2B28] font-mono tabular-nums shrink-0">
                      ₹{Number(p.basePrice || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card padding="lg">
            <CardHeader className="mb-4">
              <div>
                <CardTitle display>Coupon Performance</CardTitle>
                <CardDescription>Redemptions and activation status</CardDescription>
              </div>
              <Link
                href="/admin/coupons"
                className="text-xs font-semibold text-[#1E2B28] hover:underline inline-flex items-center gap-1"
              >
                View Coupons <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            {couponsLoading ? (
              <div className="space-y-2.5">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-14 bg-[#EAF2EF] rounded-xl animate-pulse" />
                ))}
              </div>
            ) : !coupons?.length ? (
              <EmptyState title="No coupons created yet" description="Create promotional codes to track redemptions." />
            ) : (
              <div className="space-y-2.5">
                {coupons.slice(0, 5).map((c: any) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#A3B197]/35 bg-[#F8FBF9]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-mono font-bold text-[#1E2B28] truncate">{c.code}</p>
                      <p className="text-xs text-[#52615B] tabular-nums">
                        {c.usedCount} redemption{c.usedCount !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <Badge variant={c.isActive ? 'lime' : 'neutral'}>
                      {c.isActive ? 'Active' : 'Disabled'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
