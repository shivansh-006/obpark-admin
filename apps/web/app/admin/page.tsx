'use client'

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import {
  ChevronRight,
  Plus,
  ShoppingBag,
  IndianRupee,
  Clock,
  ArrowUpRight,
  MapPin,
  Package,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react'
import { KpiCard } from '@/components/ui/KpiCard'
import { Badge } from '@/components/ui/Badge'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { SearchInput } from '@/components/ui/Input'
import { EmptyState, ErrorState } from '@/components/ui/States'
import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
} from 'ag-grid-community'
import { AgGridReact, CustomCellRendererProps } from 'ag-grid-react'
import { createObparkGridTheme } from '@/lib/theme'
import { useCategories } from '@/hooks/useCategories'
import { Header } from '@/components/admin/layout/Header'
import { MonthlyReportCard } from '@/components/admin/dashboard/MonthlyReportCard'
import Link from 'next/link'

ModuleRegistry.registerModules([AllCommunityModule])

const obparkGridTheme = createObparkGridTheme({
  headerFontSize: 12,
  fontSize: 13,
  rowHeight: 50,
  headerHeight: 40,
})

interface DashboardStats {
  totalRevenue: number
  totalOrders: number
  pendingOrders: number
  canceledOrders: number
  totalUsers: number
  totalProducts: number
  stockProducts: number
  outOfStockProducts: number
  recentOrders: { id: string; total: number; status: string; createdAt: string }[]
  salesByState: { state: string; total: number }[]
  bestSelling: { id: string; name: string; orders: number; inStock: boolean; price: number }[]
  partnerRequestsCount?: number
  contactMessagesCount?: number
  recentInquiries?: {
    id: string
    type: 'PARTNER' | 'CONTACT'
    name: string
    email: string
    preview: string
    createdAt: string
  }[]
}

function useDashboardStats() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => api.get<DashboardStats>('/admin/dashboard'),
  })
}

function orderStatusBadge(status: string) {
  const s = (status || '').toUpperCase()
  if (s === 'DELIVERED' || s === 'CONFIRMED') {
    return { variant: 'success' as const, icon: <CheckCircle2 className="h-3.5 w-3.5" /> }
  }
  if (s === 'PENDING' || s === 'PROCESSING') {
    return { variant: 'warning' as const, icon: <Clock className="h-3.5 w-3.5" /> }
  }
  if (s === 'SHIPPED' || s === 'PARTIALLY_SHIPPED') {
    return { variant: 'info' as const, icon: <Package className="h-3.5 w-3.5" /> }
  }
  if (s === 'CANCELLED' || s === 'REFUNDED') {
    return { variant: 'danger' as const, icon: <XCircle className="h-3.5 w-3.5" /> }
  }
  return { variant: 'neutral' as const, icon: null }
}

export default function DashboardPage() {
  const [productSearch, setProductSearch] = useState('')
  const { data: stats, isLoading, isError, error, refetch, isFetching } = useDashboardStats()
  const { data: categories = [] } = useCategories()

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ['admin', 'products', 'top', productSearch.trim()],
    queryFn: () => {
      const q = productSearch.trim()
      const url = q
        ? `/admin/products?limit=4&search=${encodeURIComponent(q)}`
        : '/admin/products?limit=4'
      return api.get<{ products: any[] }>(url)
    },
  })

  const recentOrdersColDefs = useMemo<ColDef<DashboardStats['recentOrders'][0]>[]>(() => {
    return [
      {
        headerName: '#',
        width: 56,
        valueGetter: (params) =>
          params.node?.rowIndex != null ? `${params.node.rowIndex + 1}` : '',
        cellClass: 'flex items-center text-[#52615B] text-xs font-mono tabular-nums',
        sortable: false,
        filter: false,
      },
      {
        headerName: 'Order ID',
        field: 'id',
        minWidth: 112,
        flex: 0.9,
        cellRenderer: (props: CustomCellRendererProps) => (
          <span className="font-mono text-[#1E2B28] text-[13px] font-semibold tabular-nums">
            #{props.value?.slice(-6)}
          </span>
        ),
      },
      {
        headerName: 'Placed',
        field: 'createdAt',
        flex: 1.4,
        minWidth: 145,
        cellRenderer: (props: CustomCellRendererProps) => {
          if (!props.value) return '—'
          const d = new Date(props.value).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
          })
          const t = new Date(props.value).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          })
          return (
            <span className="text-[#52615B] text-[13px] tabular-nums">
              {d} · {t}
            </span>
          )
        },
      },
      {
        headerName: 'Status',
        field: 'status',
        flex: 1.15,
        minWidth: 130,
        cellRenderer: (props: CustomCellRendererProps) => {
          const status = props.value || 'UNKNOWN'
          const cfg = orderStatusBadge(status)
          return (
            <Badge variant={cfg.variant} icon={cfg.icon}>
              {status.replace(/_/g, ' ')}
            </Badge>
          )
        },
      },
      {
        headerName: 'Amount',
        field: 'total',
        flex: 1,
        minWidth: 110,
        cellRenderer: (props: CustomCellRendererProps) => (
          <div className="flex items-center justify-end w-full font-bold text-[#1E2B28] text-[13.5px] font-mono tabular-nums">
            ₹{Number(props.value ?? 0).toLocaleString('en-IN')}
          </div>
        ),
        headerClass: 'text-right',
      },
    ]
  }, [])

  const bestSellingColDefs = useMemo<ColDef<DashboardStats['bestSelling'][0]>[]>(() => {
    return [
      {
        headerName: 'Product',
        field: 'name',
        flex: 2,
        minWidth: 180,
        cellRenderer: (props: CustomCellRendererProps) => (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 shrink-0 flex items-center justify-center text-xs text-[#1E2B28] font-bold">
              {props.value ? String(props.value).slice(0, 2).toUpperCase() : 'PR'}
            </div>
            <span className="text-[13.5px] font-semibold text-[#1E2B28] truncate" title={props.value}>
              {props.value}
            </span>
          </div>
        ),
      },
      {
        headerName: 'Orders',
        field: 'orders',
        flex: 0.8,
        minWidth: 90,
        cellRenderer: (props: CustomCellRendererProps) => (
          <span className="text-[13.5px] text-[#1E2B28] font-semibold font-mono tabular-nums">
            {props.value}
          </span>
        ),
      },
      {
        headerName: 'Inventory',
        field: 'inStock',
        flex: 1,
        minWidth: 118,
        cellRenderer: (props: CustomCellRendererProps) => {
          const inStock = Boolean(props.value)
          return (
            <Badge
              variant={inStock ? 'success' : 'danger'}
              icon={inStock ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
            >
              {inStock ? 'In Stock' : 'Out of Stock'}
            </Badge>
          )
        },
      },
      {
        headerName: 'Price',
        field: 'price',
        flex: 1,
        minWidth: 105,
        cellRenderer: (props: CustomCellRendererProps) => (
          <div className="flex items-center justify-end w-full text-[13.5px] font-bold text-[#1E2B28] font-mono tabular-nums">
            ₹{Number(props.value ?? 0).toLocaleString('en-IN')}
          </div>
        ),
        headerClass: 'text-right',
      },
    ]
  }, [])

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      resizable: true,
    }),
    []
  )

  return (
    <div className="min-h-screen">
      <Header title="Dashboard" />

      <div className="p-4 sm:p-6 lg:p-7 space-y-6">
        {isError && (
          <ErrorState
            title="Could not load dashboard metrics"
            description={error instanceof Error ? error.message : 'Please check your connection and retry.'}
            onRetry={() => refetch()}
          />
        )}

        {/* Top KPI Bento Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <KpiCard
            title="Total Sales"
            value={`₹${(stats?.totalRevenue ?? 0).toLocaleString('en-IN')}`}
            icon={IndianRupee}
            variant="dark"
            subtitle="Store revenue recorded"
            action={
              <Link
                href="/admin/transactions"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#D5E24A] hover:underline"
              >
                Ledger <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
            isLoading={isLoading}
          />

          <KpiCard
            title="Total Orders"
            value={(stats?.totalOrders ?? 0).toLocaleString('en-IN')}
            icon={ShoppingBag}
            variant="default"
            subtitle="All-time orders placed"
            action={
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E2B28] hover:underline"
              >
                Orders <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
            isLoading={isLoading}
          />

          <KpiCard
            title="Pending / Canceled"
            value={
              <span className="inline-flex items-baseline gap-2.5 tabular-nums">
                <span className="text-[#8F5306]">{isLoading ? '—' : stats?.pendingOrders ?? 0}</span>
                <span className="text-base font-medium text-[#A3B197]">/</span>
                <span className="text-[#B02E29]">{isLoading ? '—' : stats?.canceledOrders ?? 0}</span>
              </span>
            }
            icon={Clock}
            variant="amber"
            subtitle="Awaiting action vs. canceled"
            action={
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8F5306] hover:underline"
              >
                Review <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            }
            isLoading={isLoading}
          />

          <KpiCard
            title="Catalog Health"
            value={
              <span className="inline-flex items-baseline gap-2 tabular-nums">
                <span>{isLoading ? '—' : stats?.stockProducts ?? 0}</span>
                <span className="text-sm font-medium text-[#52615B]">in stock</span>
              </span>
            }
            icon={Package}
            variant="emerald"
            subtitle={
              isLoading
                ? 'Loading inventory'
                : `${stats?.totalProducts ?? 0} total · ${stats?.outOfStockProducts ?? 0} out of stock`
            }
            action={
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                aria-label="Refresh dashboard metrics"
                className="p-1.5 rounded-lg text-[#1B6A47] hover:bg-[#23865A]/12 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              </button>
            }
            isLoading={isLoading}
          />
        </div>

        {/* Middle Bento Row: Monthly Revenue Chart + Real Sales by State */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 min-w-0">
            <MonthlyReportCard stats={stats} statsLoading={isLoading} />
          </div>

          <Card padding="md" className="flex flex-col">
            <CardHeader className="pb-4 border-b border-[#A3B197]/35">
              <div>
                <CardTitle display className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#1E2B28]" />
                  Sales by State
                </CardTitle>
                <CardDescription>Verified regional order revenue</CardDescription>
              </div>
              <Link
                href="/admin/analytics"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E2B28] px-2.5 py-1 rounded-full bg-[#EAF2EF] border border-[#A3B197]/55 hover:bg-[#D5E24A]/45 transition-colors"
              >
                Analytics <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            <div className="flex-1 pt-4 space-y-3.5">
              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-11 rounded-xl bg-[#EAF2EF] animate-pulse" />
                  ))}
                </div>
              ) : stats?.salesByState && stats.salesByState.length > 0 ? (
                stats.salesByState.map((s) => {
                  const max = stats.salesByState[0].total || 1
                  const widthPct = Math.max(8, Math.round((s.total / max) * 100))
                  return (
                    <div key={s.state} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="h-7 w-7 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 text-[11px] font-bold text-[#1E2B28] flex items-center justify-center shrink-0">
                            {s.state.slice(0, 2).toUpperCase()}
                          </span>
                          <span className="font-semibold text-[#1E2B28] truncate">{s.state}</span>
                        </div>
                        <span className="font-mono font-bold text-[#1E2B28] tabular-nums shrink-0">
                          ₹{Number(s.total).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#EAF2EF] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#101817]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  )
                })
              ) : (
                <EmptyState
                  icon={<MapPin className="h-5 w-5" />}
                  title="No regional sales yet"
                  description="Completed orders with shipping state details will appear here."
                  className="py-8"
                />
              )}
            </div>

            {!isLoading && (
              <div className="mt-4 pt-3.5 border-t border-[#A3B197]/35 flex items-center justify-between text-xs text-[#52615B]">
                <span>Registered customers</span>
                <span className="font-mono font-bold text-[#1E2B28] tabular-nums">
                  {(stats?.totalUsers ?? 0).toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </Card>
        </div>

        {/* Bottom Bento Row 1: Recent Orders + Top Products */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <Card padding="md" className="xl:col-span-2 flex flex-col min-w-0">
            <CardHeader className="mb-4">
              <div>
                <CardTitle display>Recent Orders</CardTitle>
                <CardDescription>Latest store transactions and fulfillment state</CardDescription>
              </div>
              <Link
                href="/admin/orders"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#D5E24A] bg-[#101817] hover:bg-[#1E2B28] transition-colors"
              >
                Manage Orders <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            <div className="obpark-grid w-full rounded-xl overflow-hidden border border-[#A3B197]/50" style={{ height: '300px' }}>
              <AgGridReact
                theme={obparkGridTheme}
                rowData={stats?.recentOrders ?? []}
                columnDefs={recentOrdersColDefs}
                defaultColDef={defaultColDef}
                rowHeight={50}
                headerHeight={40}
                loading={isLoading}
                animateRows={true}
                enableCellTextSelection={true}
                overlayNoRowsTemplate="<div class='p-6 text-center text-[#52615B] text-sm'>No orders recorded yet</div>"
                overlayLoadingTemplate="<div class='p-6 text-center text-[#1E2B28] text-sm font-medium'>Loading recent orders...</div>"
              />
            </div>
          </Card>

          <Card padding="md" className="flex flex-col">
            <CardHeader className="mb-3">
              <div>
                <CardTitle display>Top Products</CardTitle>
                <CardDescription>Quick catalog search</CardDescription>
              </div>
              <Link
                href="/admin/products"
                className="text-xs font-semibold text-[#1E2B28] hover:underline"
              >
                View all
              </Link>
            </CardHeader>

            <SearchInput
              value={productSearch}
              onChange={setProductSearch}
              placeholder="Filter catalog..."
              containerClassName="mb-3.5"
            />

            <div className="space-y-2.5 flex-1">
              {productsLoading ? (
                [...Array(4)].map((_, i) => (
                  <div key={i} className="h-14 bg-[#EAF2EF] rounded-xl animate-pulse" />
                ))
              ) : productsData?.products?.length ? (
                productsData.products.slice(0, 4).map((p: any) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-[#A3B197]/35 bg-[#F8FBF9] hover:bg-[#EAF2EF]/70 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-lg bg-white border border-[#A3B197]/55 shrink-0 flex items-center justify-center text-xs text-[#1E2B28] font-bold">
                      {p.name ? String(p.name).slice(0, 2).toUpperCase() : 'PR'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] font-semibold text-[#1E2B28] truncate">
                        {p.name}
                      </p>
                      <p className="text-xs text-[#52615B] font-mono truncate">
                        SKU: {p.sku || '—'}
                      </p>
                    </div>
                    <p className="text-[13.5px] font-bold font-mono tabular-nums text-[#1E2B28] shrink-0">
                      ₹{Number(p.basePrice || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))
              ) : (
                <EmptyState
                  title="No matching products"
                  description="Try a different keyword or add a new item."
                  className="py-6"
                />
              )}
            </div>
          </Card>
        </div>

        {/* Bottom Bento Row 2: Best Selling + Quick Add */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <Card padding="md" className="xl:col-span-2 flex flex-col min-w-0">
            <CardHeader className="mb-4">
              <div>
                <CardTitle display>Best Selling Products</CardTitle>
                <CardDescription>Top catalog items ranked by order count</CardDescription>
              </div>
              <Link
                href="/admin/products"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#1E2B28] bg-[#EAF2EF] border border-[#A3B197]/70 hover:bg-[#D5E24A]/50 transition-colors"
              >
                All Products <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </CardHeader>

            <div className="obpark-grid w-full rounded-xl overflow-hidden border border-[#A3B197]/50" style={{ height: '300px' }}>
              <AgGridReact
                theme={obparkGridTheme}
                rowData={stats?.bestSelling ?? []}
                columnDefs={bestSellingColDefs}
                defaultColDef={defaultColDef}
                rowHeight={50}
                headerHeight={40}
                loading={isLoading}
                animateRows={true}
                enableCellTextSelection={true}
                overlayNoRowsTemplate="<div class='p-6 text-center text-[#52615B] text-sm'>No sales data available yet</div>"
                overlayLoadingTemplate="<div class='p-6 text-center text-[#1E2B28] text-sm font-medium'>Loading products...</div>"
              />
            </div>
          </Card>

          <Card padding="md" className="flex flex-col">
            <CardHeader className="mb-4">
              <div>
                <CardTitle display>Quick Actions</CardTitle>
                <CardDescription>Categories &amp; rapid product listing</CardDescription>
              </div>
              <Link
                href="/admin/products/add"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-[#1E2B28] bg-[#D5E24A] hover:bg-[#C6D43B] border border-[#A3B197]/70 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" /> New
              </Link>
            </CardHeader>

            <div className="space-y-2 mb-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#52615B] px-1">
                Categories
              </p>
              {categories.slice(0, 4).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/admin/products?category=${encodeURIComponent(cat.name)}`}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-[#A3B197]/40 hover:border-[#2A2720]/35 hover:bg-[#EAF2EF]/75 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 flex items-center justify-center text-xs font-bold text-[#1E2B28] shrink-0">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="text-[13.5px] font-semibold text-[#1E2B28] truncate">
                      {cat.name}
                    </span>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#52615B] shrink-0" />
                </Link>
              ))}
              {categories.length === 0 && (
                <p className="text-[13px] text-[#52615B] px-1 py-2">No categories created yet.</p>
              )}
            </div>

            <div className="mt-auto pt-3 border-t border-[#A3B197]/35 flex items-center justify-between text-xs font-semibold">
              <Link href="/admin/categories" className="text-[#1E2B28] hover:underline">
                Manage categories
              </Link>
              <Link href="/admin/vendors" className="text-[#1E2B28] hover:underline">
                View vendors
              </Link>
            </div>
          </Card>
        </div>

        <Card padding="md">
          <CardHeader className="mb-3">
            <div>
              <CardTitle display>Contact Us &amp; Partner Requests</CardTitle>
              <CardDescription>
                {stats?.partnerRequestsCount ?? 0} partner request{(stats?.partnerRequestsCount ?? 0) === 1 ? '' : 's'} ·{' '}
                {stats?.contactMessagesCount ?? 0} contact message{(stats?.contactMessagesCount ?? 0) === 1 ? '' : 's'}
              </CardDescription>
            </div>
            <Link
              href="/admin/inquiries"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E2B28] hover:underline"
            >
              View all <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          {stats?.recentInquiries && stats.recentInquiries.length > 0 ? (
            <div className="divide-y divide-[#A3B197]/30">
              {stats.recentInquiries.map((inq) => (
                <div key={inq.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant={inq.type === 'PARTNER' ? 'info' : 'neutral'}>
                        {inq.type === 'PARTNER' ? 'Partner Request' : 'Contact Us'}
                      </Badge>
                      <span className="text-sm font-semibold text-[#1E2B28]">{inq.name}</span>
                      <span className="text-xs text-[#52615B]">{inq.email}</span>
                    </div>
                    <p className="text-xs text-[#44534D] truncate">{inq.preview}</p>
                  </div>
                  <span className="text-xs text-[#52615B] shrink-0 tabular-nums">
                    {new Date(inq.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#52615B] py-2">No contact or partner submissions yet.</p>
          )}
        </Card>
      </div>
    </div>
  )
}
