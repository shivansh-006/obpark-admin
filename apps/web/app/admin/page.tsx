'use client'

import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { MoreVertical, Search, ChevronRight, Plus, Filter, ShoppingBag, IndianRupee, Clock } from 'lucide-react'
import { KpiCard } from '@/components/ui/KpiCard'
import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
} from 'ag-grid-community'
import { AgGridReact, CustomCellRendererProps } from 'ag-grid-react'
import { microgrammaBold } from '@/lib/fonts'
import { createObparkGridTheme } from '@/lib/theme'
import { useCategories } from '@/hooks/useCategories'
import { Header } from '@/components/admin/layout/Header'
import { MonthlyReportCard } from '@/components/admin/dashboard/MonthlyReportCard'
import Link from 'next/link'

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule])

// Custom AG Grid theme matching OBPARK INC board palette
const obparkGridTheme = createObparkGridTheme({
  headerFontSize: 11,
  fontSize: 11,
  rowHeight: 44,
  headerHeight: 36,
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
}

function useDashboardStats() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => api.get<DashboardStats>('/admin/dashboard'),
  })
}

const MOCK_LIVE_USERS_BARS = [3, 5, 4, 7, 6, 8, 5, 9, 7, 6, 8, 10, 7, 6, 5, 7, 9, 8, 6, 7, 8, 5, 6, 7, 9, 8, 6, 7]

export default function DashboardPage() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [productSearch, setProductSearch] = useState('')
  const { data: stats, isLoading } = useDashboardStats()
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

  // Recent Orders AG Grid Column Definitions
  const recentOrdersColDefs = useMemo<ColDef<DashboardStats['recentOrders'][0]>[]>(() => {
    return [
      {
        headerName: 'No',
        width: 55,
        valueGetter: (params) =>
          params.node?.rowIndex != null ? `${params.node.rowIndex + 1}.` : '',
        cellClass: 'flex items-center text-[#78857F] text-xs font-mono',
        sortable: false,
        filter: false,
      },
      {
        headerName: 'Order ID',
        field: 'id',
        width: 100,
        cellRenderer: (props: CustomCellRendererProps) => (
          <div className="flex items-center w-full h-full">
            <span className="font-mono text-[#263431] text-sm font-semibold">
              #{props.value?.slice(-4)}
            </span>
          </div>
        ),
        cellClass: 'flex items-center',
      },
      {
        headerName: 'Order Date',
        field: 'createdAt',
        flex: 1.6,
        minWidth: 140,
        cellRenderer: (props: CustomCellRendererProps) => {
          if (!props.value) return null
          const d = new Date(props.value).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
          })
          const t = new Date(props.value).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          })
          return (
            <div className="flex items-center w-full h-full text-[#78857F] text-xs font-mono">
              {d} | {t}
            </div>
          )
        },
        cellClass: 'flex items-center',
      },
      {
        headerName: 'Status',
        field: 'status',
        flex: 1.1,
        minWidth: 110,
        cellRenderer: (props: CustomCellRendererProps) => {
          const status = props.value
          const isSuccess = status === 'CONFIRMED' || status === 'DELIVERED'
          const isPending = status === 'PENDING'
          const dotColor = isSuccess
            ? 'bg-[#23865A]'
            : isPending
            ? 'bg-[#E99A35]'
            : 'bg-[#D94B45]'

          return (
            <div className="flex items-center w-full h-full">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                <span className="text-[#263431]">{status}</span>
              </span>
            </div>
          )
        },
        cellClass: 'flex items-center',
      },
      {
        headerName: 'Amount',
        field: 'total',
        flex: 1,
        minWidth: 95,
        cellRenderer: (props: CustomCellRendererProps) => (
          <div className="flex items-center justify-end w-full h-full font-bold text-[#263431] text-sm font-mono">
            ₹{Number(props.value ?? 0).toLocaleString('en-IN')}
          </div>
        ),
        cellClass: 'flex items-center justify-end',
        headerClass: 'text-right',
      },
    ]
  }, [])

  // Best Selling Products AG Grid Column Definitions
  const bestSellingColDefs = useMemo<ColDef<DashboardStats['bestSelling'][0]>[]>(() => {
    return [
      {
        headerName: 'PRODUCT',
        field: 'name',
        flex: 2,
        minWidth: 160,
        cellRenderer: (props: CustomCellRendererProps) => (
          <div className="flex items-center gap-2 w-full h-full">
            <div className="w-7 h-7 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 shrink-0 flex items-center justify-center text-[10px] text-[#2A2720] font-bold">
              {props.value ? String(props.value).slice(0, 2).toUpperCase() : 'PR'}
            </div>
            <span className="text-sm font-semibold text-[#263431] truncate" title={props.value}>
              {props.value}
            </span>
          </div>
        ),
        cellClass: 'flex items-center',
      },
      {
        headerName: 'TOTAL ORDER',
        field: 'orders',
        flex: 1,
        minWidth: 95,
        cellRenderer: (props: CustomCellRendererProps) => (
          <div className="flex items-center w-full h-full text-sm text-[#263431] font-semibold font-mono">
            {props.value}
          </div>
        ),
        cellClass: 'flex items-center',
      },
      {
        headerName: 'STATUS',
        field: 'inStock',
        flex: 1.1,
        minWidth: 105,
        cellRenderer: (props: CustomCellRendererProps) => {
          const inStock = Boolean(props.value)
          return (
            <div className="flex items-center w-full h-full">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <span className={`h-1.5 w-1.5 rounded-full ${inStock ? 'bg-[#23865A]' : 'bg-[#D94B45]'}`} />
                <span className={inStock ? 'text-[#23865A]' : 'text-[#D94B45]'}>
                  {inStock ? 'Stock' : 'Stock out'}
                </span>
              </span>
            </div>
          )
        },
        cellClass: 'flex items-center',
      },
      {
        headerName: 'PRICE',
        field: 'price',
        flex: 1,
        minWidth: 90,
        cellRenderer: (props: CustomCellRendererProps) => (
          <div className="flex items-center justify-end w-full h-full text-sm font-bold text-[#263431] font-mono">
            ₹{Number(props.value ?? 0).toLocaleString('en-IN')}
          </div>
        ),
        cellClass: 'flex items-center justify-end',
        headerClass: 'text-right',
      },
    ]
  }, [])

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      resizable: true,
      cellClass: 'flex items-center',
    }),
    []
  )

  return (
    <div className="min-h-screen bg-[#D0DDD4]">
      <Header title="Dashboard" onMenuClick={() => setDrawerOpen(true)} />

      {/* Scoped CSS enforcing vertical Y-axis centering for dashboard AG Grids */}
      <style>{`
        .ag-grid-dashboard .ag-cell {
          display: flex !important;
          align-items: center !important;
        }
        .ag-grid-dashboard .ag-cell-wrapper {
          display: flex !important;
          align-items: center !important;
          height: 100% !important;
          width: 100% !important;
        }
        .ag-grid-dashboard .ag-cell-value {
          display: flex !important;
          align-items: center !important;
          height: 100% !important;
          width: 100% !important;
        }
        .ag-grid-dashboard .ag-react-container {
          display: flex !important;
          align-items: center !important;
          height: 100% !important;
          width: 100% !important;
        }
        .ag-grid-dashboard .ag-header-cell-label {
          display: flex !important;
          align-items: center !important;
          height: 100% !important;
        }
      `}</style>

      <div className="p-6 space-y-6">

        {/* KPI Cards Row — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
          <KpiCard
            title="Total Sales"
            value={`₹${(stats?.totalRevenue ?? 0).toLocaleString('en-IN')}`}
            icon={IndianRupee}
            subtitle="Last 7 days"
            action={
              <Link href="/admin/transactions" className="text-xs px-3 py-1 rounded-full border border-[#A3B197] text-[#2A2720] bg-[#EAF2EF] hover:bg-[#D5E24A]/40 font-semibold transition-colors">
                Details
              </Link>
            }
            isLoading={isLoading}
          />

          <KpiCard
            title="Total Orders"
            value={(stats?.totalOrders ?? 0).toLocaleString()}
            icon={ShoppingBag}
            subtitle="Last 7 days"
            action={
              <Link href="/admin/orders" className="text-xs px-3 py-1 rounded-full border border-[#A3B197] text-[#2A2720] bg-[#EAF2EF] hover:bg-[#D5E24A]/40 font-semibold transition-colors">
                Details
              </Link>
            }
            isLoading={isLoading}
          />

          <KpiCard
            title="Pending & Canceled"
            value={
              <span className="flex items-center gap-3 text-xl">
                <span className="text-[#E99A35] font-mono">{isLoading ? '—' : stats?.pendingOrders ?? 0} Pnd</span>
                <span className="text-[#A3B197]">/</span>
                <span className="text-[#D94B45] font-mono">{isLoading ? '—' : stats?.canceledOrders ?? 0} Can</span>
              </span>
            }
            icon={Clock}
            subtitle="Last 7 days"
            variant="amber"
            action={
              <Link href="/admin/orders" className="text-xs px-3 py-1 rounded-full border border-[#A3B197] text-[#2A2720] bg-[#EAF2EF] hover:bg-[#D5E24A]/40 font-semibold transition-colors">
                Details
              </Link>
            }
            isLoading={isLoading}
          />
        </div>

        {/* Middle Row: Chart + Live Users */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 ">

          <div className="lg:col-span-2">
            <MonthlyReportCard stats={stats} statsLoading={isLoading} />
          </div>

          <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-5 shadow-xs">
            <div className="flex items-start justify-between">
              <p className="text-xs text-[#2A2720] font-bold uppercase tracking-wider font-michroma">Live user tracking</p>
              <MoreVertical className="h-4 w-4 text-[#78857F]" />
            </div>
            <p className="text-3xl font-bold text-[#2A2720] mt-1 font-mono">42</p>
            <p className="text-xs text-[#23865A] font-medium mt-3 mb-2">Active sessions (Demo)</p>

            <div className="flex items-end gap-0.5 h-12 mb-4">
              {MOCK_LIVE_USERS_BARS.map((h, i) => (
                <div key={i} className="flex-1 rounded-sm bg-[#2A2720]/75 hover:bg-[#D5E24A] transition-colors" style={{ height: `${h * 10}%` }} />
              ))}
            </div>

            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-[#2A2720]">Sales by State</p>
              <p className="text-xs font-semibold text-[#2A2720]">Sales</p>
            </div>

            <div className="space-y-3">
              {isLoading ? (
                <p className="text-xs text-[#78857F]">Loading...</p>
              ) : stats?.salesByState && stats.salesByState.length > 0 ? (
                stats.salesByState.map((s) => {
                  const max = stats.salesByState[0].total || 1
                  const widthPct = Math.max(10, Math.round((s.total / max) * 100))
                  return (
                    <div key={s.state} className="flex items-center gap-2">
                      <span className="text-[0.625rem] font-bold w-6 h-6 rounded-full bg-[#EAF2EF] border border-[#A3B197]/70 flex items-center justify-center text-[#2A2720]">
                        {s.state.slice(0, 2).toUpperCase()}
                      </span>
                      <div className="flex-1">
                        <p className="text-xs font-bold text-[#263431] font-mono">₹{s.total.toLocaleString('en-IN')}</p>
                        <p className="text-[0.625rem] text-[#78857F]">{s.state}</p>
                        <div className="h-1.5 bg-gradient-to-r from-[#2A2720] to-[#D5E24A] rounded-full mt-1.5" style={{ width: `${widthPct}%` }} />
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="text-xs text-[#78857F]">No state-wise sales yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Row: Transaction + Top Products */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          <div className="lg:col-span-2 bg-white border border-[#A3B197]/60 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className={`${microgrammaBold.className} font-semibold text-[1.125rem] text-[#2A2720]`}>Transaction</h2>
                <Link
                  href="/admin/orders"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#D5E24A] bg-[#2A2720] hover:bg-[#101817] font-semibold transition-colors"
                >
                  <Filter className="h-3.5 w-3.5" /> View All
                </Link>
              </div>

              {/* AG Grid for Recent Orders */}
              <div
                className="ag-grid-dashboard w-full rounded-xl overflow-hidden border border-[#A3B197]/60"
                style={{ height: '270px' }}
              >
                <style jsx global>{`
                  .ag-grid-dashboard .ag-cell,
                  .ag-grid-dashboard .ag-cell-wrapper,
                  .ag-grid-dashboard .ag-cell-value,
                  .ag-grid-dashboard .ag-react-container,
                  .ag-grid-dashboard .ag-header-cell-label {
                    display: flex !important;
                    align-items: center !important;
                    height: 100% !important;
                  }
                `}</style>
                <AgGridReact
                  theme={obparkGridTheme}
                  rowData={stats?.recentOrders ?? []}
                  columnDefs={recentOrdersColDefs}
                  defaultColDef={defaultColDef}
                  autoSizeStrategy={{ type: 'fitGridWidth', defaultMinWidth: 70 }}
                  onGridReady={(params) => params.api.sizeColumnsToFit()}
                  rowHeight={44}
                  headerHeight={34}
                  loading={isLoading}
                  animateRows={true}
                  enableCellTextSelection={true}
                  overlayNoRowsTemplate="<div class='p-6 text-center text-[#78857F] text-xs'>No orders yet</div>"
                  overlayLoadingTemplate="<div class='p-6 text-center text-[#2A2720] text-xs font-medium'>Loading orders...</div>"
                />
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <Link href="/admin/orders" className="text-xs px-3.5 py-1.5 rounded-full border border-[#A3B197] text-[#2A2720] bg-[#EAF2EF] hover:bg-[#D5E24A]/40 font-semibold transition-colors">
                Details
              </Link>
            </div>
          </div>

          <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className={`${microgrammaBold.className} font-bold text-[1.125rem] text-[#2A2720]`}>Top Products</h2>
              <Link href="/admin/products" className="text-xs text-[#2A2720] font-semibold cursor-pointer hover:underline">All Products</Link>
            </div>
            <div className="relative mb-3">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#78857F]" />
              <input
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-8 pr-2 py-1.5 rounded-xl bg-[#EAF2EF]/70 border border-[#A3B197]/70 text-xs text-[#263431] placeholder:text-[#78857F] outline-none focus:border-[#2A2720] focus:ring-1 focus:ring-[#D5E24A]"
              />
            </div>
            <div className="space-y-3">
              {productsLoading ? (
                [...Array(4)].map((_, i) => <div key={i} className="h-10 bg-[#EAF2EF] rounded animate-pulse" />)
              ) : productsData?.products?.length ? (
                productsData.products.slice(0, 4).map((p: any) => (
                  <div key={p.id} className="flex items-center gap-3 border-b border-[#A3B197]/30 pb-3 last:border-0">
                    <div className="h-10 w-10 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 shrink-0 flex items-center justify-center text-xs text-[#2A2720] font-bold">
                      {p.name ? String(p.name).slice(0, 2).toUpperCase() : 'PR'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-[#263431] truncate">{p.name}</p>
                      <p className="text-[0.625rem] text-[#78857F] font-mono">Item: #{p.sku}</p>
                    </div>
                    <p className="text-xs font-bold font-mono text-[#263431]">₹{Number(p.basePrice).toLocaleString('en-IN')}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#78857F] py-4 text-center">No products yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Last Row: Best Selling + Add New Product */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          <div className="lg:col-span-2 bg-white border border-[#A3B197]/60 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className={`${microgrammaBold.className} font-bold text-[1.125rem] text-[#2A2720]`}>Best selling product</h2>
                <Link
                  href="/admin/products"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs text-[#D5E24A] bg-[#2A2720] hover:bg-[#101817] font-semibold transition-colors"
                >
                  <Filter className="h-3.5 w-3.5" /> All Products
                </Link>
              </div>

              {/* AG Grid for Best Selling Products */}
              <div
                className="ag-grid-dashboard w-full rounded-xl overflow-hidden border border-[#A3B197]/60"
                style={{ height: '270px' }}
              >
                <AgGridReact
                  theme={obparkGridTheme}
                  rowData={stats?.bestSelling ?? []}
                  columnDefs={bestSellingColDefs}
                  defaultColDef={defaultColDef}
                  autoSizeStrategy={{ type: 'fitGridWidth', defaultMinWidth: 70 }}
                  onGridReady={(params) => params.api.sizeColumnsToFit()}
                  rowHeight={44}
                  headerHeight={34}
                  loading={isLoading}
                  animateRows={true}
                  enableCellTextSelection={true}
                  overlayNoRowsTemplate="<div class='p-6 text-center text-[#78857F] text-xs'>No products yet</div>"
                  overlayLoadingTemplate="<div class='p-6 text-center text-[#2A2720] text-xs font-medium'>Loading products...</div>"
                />
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <Link href="/admin/products" className="text-xs px-3.5 py-1.5 rounded-full border border-[#A3B197] text-[#2A2720] bg-[#EAF2EF] hover:bg-[#D5E24A]/40 font-semibold transition-colors">
                Details
              </Link>
            </div>
          </div>

          <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-1">
              <h2 className={`${microgrammaBold.className} font-bold text-[1.125rem] text-[#2A2720]`}>Add New Product</h2>
              <Link href="/admin/products/add" className="text-xs text-[#2A2720] font-bold flex items-center gap-1 hover:underline">
                <Plus className="h-3 w-3" /> Add New
              </Link>
            </div>
            <p className="text-xs text-[#78857F] mb-3">Categories</p>
            <div className="space-y-2 mb-4">
              {categories.slice(0, 3).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/admin/products?category=${encodeURIComponent(cat.name)}`}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-[#A3B197]/40 hover:border-[#A3B197] hover:bg-[#EAF2EF]/60 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 flex items-center justify-center text-xs font-bold text-[#2A2720]">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </div>
                    <span className="text-xs font-semibold text-[#263431]">{cat.name}</span>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-[#78857F]" />
                </Link>
              ))}
              {categories.length === 0 && <p className="text-xs text-[#78857F]">No categories yet</p>}
            </div>
            <Link href="/admin/categories" className="text-xs text-[#2A2720] font-bold w-full text-center mb-4 block hover:underline">See more</Link>

            <p className="text-xs text-[#78857F] mb-3">Product</p>
            <div className="space-y-3">
              {(productsData?.products?.slice(0, 3) ?? []).map((p: any) => (
                <div key={p.id} className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg bg-[#EAF2EF] border border-[#A3B197]/60 shrink-0 flex items-center justify-center text-xs font-bold text-[#2A2720]">
                    {p.name ? String(p.name).slice(0, 2).toUpperCase() : 'PR'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#263431] truncate">{p.name}</p>
                    <p className="text-[0.625rem] text-[#2A2720] font-mono font-bold">
                      ₹{Number(p.basePrice || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <Link
                    href="/admin/products/add"
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] font-bold transition-colors"
                  >
                    <Plus className="h-3 w-3" /> Add
                  </Link>
                </div>
              ))}
            </div>
            <Link href="/admin/products" className="text-xs text-[#2A2720] font-bold w-full text-center mt-3 block hover:underline">See more</Link>
          </div>
        </div>

      </div>
    </div>
  )
}
