'use client'

import { useState, useMemo, useRef, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Header } from '@/components/admin/layout/Header'
import { microgrammaBold } from '@/lib/fonts'
import { Plus, Search, Filter, X, Trash2, Loader2, Download, Ticket, CheckCircle2, Clock, TrendingUp } from 'lucide-react'
import { KpiCard } from '@/components/ui/KpiCard'
import { useForm } from 'react-hook-form'
import { dialog } from '@/lib/dialog'
import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
} from 'ag-grid-community'
import { AgGridReact, CustomCellRendererProps } from 'ag-grid-react'
import { createObparkGridTheme } from '@/lib/theme'

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule])

// Custom AG Grid theme matching OBPARK INC board palette
const obparkGridTheme = createObparkGridTheme({
  headerFontSize: 12,
  fontSize: 12,
  rowHeight: 48,
  headerHeight: 40,
})

interface Coupon {
  id: string
  code: string
  description?: string
  discountType: 'FLAT' | 'PERCENTAGE'
  discountValue: number
  minOrderValue?: number
  maxUses?: number
  usedCount: number
  isActive: boolean
  expiresAt?: string
}

const TABS = ['All Coupons', 'Active', 'Disabled', 'Expired']

function isExpired(coupon: Coupon) {
  return !!coupon.expiresAt && new Date(coupon.expiresAt) < new Date()
}

export default function CouponsPage() {
  const [activeTab, setActiveTab] = useState('All Coupons')
  const [search, setSearch] = useState('')
  const [showFloatingFilters, setShowFloatingFilters] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [showValidator, setShowValidator] = useState(false)
  const [testCode, setTestCode] = useState('')
  const [testSubtotal, setTestSubtotal] = useState('1500')
  const [validationResult, setValidationResult] = useState<{
    discount: number
    finalTotal: number
    code: string
  } | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const gridRef = useRef<AgGridReact<Coupon>>(null)
  const qc = useQueryClient()

  const { data: coupons, isLoading } = useQuery({
    queryKey: ['admin', 'coupons'],
    queryFn: () => api.get<Coupon[]>('/coupons'),
  })

  const createCoupon = useMutation({
    mutationFn: (data: any) => api.post('/coupons', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'coupons'] })
      setShowForm(false)
      reset()
    },
  })

  const toggleCoupon = useMutation({
    mutationFn: (id: string) => api.patch(`/coupons/${id}/toggle`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'coupons'] }),
  })

  const deleteCoupon = useMutation({
    mutationFn: (id: string) => api.delete<{ success: boolean }>(`/coupons/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'coupons'] }),
  })

  const validateCoupon = useMutation({
    mutationFn: (payload: { code: string; subtotal: number }) =>
      api.post<{ coupon: Coupon; discount: number; finalTotal: number }>(
        '/coupons/validate',
        payload,
      ),
    onSuccess: (res) => {
      setValidationError(null)
      setValidationResult({
        code: res.coupon?.code || testCode.toUpperCase(),
        discount: res.discount,
        finalTotal: res.finalTotal,
      })
    },
    onError: (err: any) => {
      setValidationResult(null)
      setValidationError(err?.message || 'Coupon is invalid or expired.')
    },
  })

  const handleDeleteCoupon = async (id: string, code: string) => {
    const confirmed = await dialog.confirm({
      title: 'Delete Coupon',
      message: `Are you sure you want to permanently delete coupon "${code}"? This action cannot be undone.`,
      confirmText: 'Delete Coupon',
      cancelText: 'Cancel',
      variant: 'danger',
    })
    if (!confirmed) return

    deleteCoupon.mutate(id, {
      onError: (err: any) => {
        dialog.alert({
          title: 'Delete Failed',
          message: err?.message || 'Failed to delete coupon.',
          variant: 'error',
        })
      },
    })
  }

  interface CouponFormValues {
    code: string
    description?: string
    discountType: 'FLAT' | 'PERCENTAGE'
    discountValue: string
    minOrderValue?: string
    maxUses?: string
    expiresAt?: string
  }

  const { register, handleSubmit, reset, watch } = useForm<CouponFormValues>({
    defaultValues: { discountType: 'FLAT' },
  })
  const discountType = watch('discountType')

  const onSubmit = (data: any) => {
    createCoupon.mutate(
      {
        ...data,
        discountValue: parseFloat(data.discountValue),
        minOrderValue: data.minOrderValue ? parseFloat(data.minOrderValue) : undefined,
        maxUses: data.maxUses ? parseInt(data.maxUses) : undefined,
        expiresAt: data.expiresAt || undefined,
      },
      {
        onError: (err: any) => {
          dialog.alert({
            title: 'Creation Failed',
            message: err?.message || 'Failed to create coupon. Please check that the code is unique.',
            variant: 'error',
          })
        },
      }
    )
  }

  const filtered = (coupons ?? []).filter((c) => {
    if (activeTab === 'Active' && (!c.isActive || isExpired(c))) return false
    if (activeTab === 'Disabled' && c.isActive) return false
    if (activeTab === 'Expired' && !isExpired(c)) return false
    if (search.trim()) {
      const q = search.toLowerCase().trim()
      const matchCode = c.code.toLowerCase().includes(q)
      const matchDesc = (c.description || '').toLowerCase().includes(q)
      if (!matchCode && !matchDesc) return false
    }
    return true
  })

  const total = coupons?.length ?? 0
  const activeCount = coupons?.filter((c) => c.isActive && !isExpired(c)).length ?? 0
  const expiredCount = coupons?.filter(isExpired).length ?? 0
  const totalUses = coupons?.reduce((sum, c) => sum + c.usedCount, 0) ?? 0

  const handleExportCsv = useCallback(() => {
    gridRef.current?.api.exportDataAsCsv({
      fileName: `obpark_coupons_${new Date().toISOString().slice(0, 10)}.csv`,
    })
  }, [])

  // Cell Renderers with strict Y-axis vertical centering
  const CodeCellRenderer = useCallback((props: CustomCellRendererProps<Coupon>) => {
    const code = props.value || '—'
    return (
      <div className="flex items-center w-full h-full">
        <span className="inline-flex items-center font-mono font-bold text-[#2A2720] text-sm bg-[#EAF2EF] px-2.5 py-0.5 rounded border border-[#A3B197]/60 truncate">
          {code}
        </span>
      </div>
    )
  }, [])

  const DescriptionCellRenderer = useCallback((props: CustomCellRendererProps<Coupon>) => {
    const desc = props.value || '—'
    return (
      <div className="flex items-center w-full h-full text-sm text-[#263431] truncate" title={desc}>
        {desc}
      </div>
    )
  }, [])

  const DiscountCellRenderer = useCallback((props: CustomCellRendererProps<Coupon>) => {
    const c = props.data
    if (!c) return null
    const text =
      c.discountType === 'FLAT'
        ? `₹${Number(c.discountValue).toLocaleString('en-IN')} off`
        : `${c.discountValue}% off`
    return (
      <div className="flex items-center w-full h-full font-semibold text-[#263431] text-sm">
        {text}
      </div>
    )
  }, [])

  const MinOrderCellRenderer = useCallback((props: CustomCellRendererProps<Coupon>) => {
    const c = props.data
    if (!c) return null
    const text = c.minOrderValue ? `₹${Number(c.minOrderValue).toLocaleString('en-IN')}` : '—'
    return (
      <div className="flex items-center w-full h-full text-[#78857F] font-mono text-sm">
        {text}
      </div>
    )
  }, [])

  const UsesCellRenderer = useCallback((props: CustomCellRendererProps<Coupon>) => {
    const c = props.data
    if (!c) return null
    const text = `${c.usedCount}${c.maxUses ? `/${c.maxUses}` : ''}`
    return (
      <div className="flex items-center w-full h-full text-[#263431] text-sm font-mono">
        {text}
      </div>
    )
  }, [])

  const ExpiresCellRenderer = useCallback((props: CustomCellRendererProps<Coupon>) => {
    const c = props.data
    if (!c) return null
    const text = c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN') : 'Never'
    return (
      <div className="flex items-center w-full h-full text-[#78857F] text-xs font-mono">
        {text}
      </div>
    )
  }, [])

  const StatusCellRenderer = useCallback((props: CustomCellRendererProps<Coupon>) => {
    const c = props.data
    if (!c) return null
    const expired = isExpired(c)
    const dotColor = expired ? 'bg-[#78857F]' : c.isActive ? 'bg-[#23865A]' : 'bg-[#D94B45]'
    const badgeStyle = expired
      ? 'bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/60'
      : c.isActive
      ? 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30'
      : 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30'
    const statusText = expired ? 'Expired' : c.isActive ? 'Active' : 'Disabled'

    return (
      <div className="flex items-center w-full h-full">
        <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 rounded-full font-medium border ${badgeStyle}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
          {statusText}
        </span>
      </div>
    )
  }, [])

  const ActionCellRenderer = useCallback(
    (props: CustomCellRendererProps<Coupon>) => {
      const c = props.data
      if (!c) return null
      const expired = isExpired(c)

      return (
        <div className="flex items-center justify-end gap-2 w-full h-full pr-2">
          <button
            onClick={() => toggleCoupon.mutate(c.id)}
            disabled={expired || toggleCoupon.isPending}
            className={`text-xs px-3 py-1 rounded-full border transition-colors font-medium disabled:opacity-40 ${
              c.isActive
                ? 'border-[#D94B45]/40 text-[#D94B45] hover:bg-[#D94B45]/10'
                : 'border-[#23865A]/40 text-[#23865A] hover:bg-[#23865A]/10'
            }`}
            type="button"
          >
            {c.isActive ? 'Disable' : 'Enable'}
          </button>
          <button
            type="button"
            onClick={() => handleDeleteCoupon(c.id, c.code)}
            disabled={deleteCoupon.isPending}
            title="Delete coupon"
            aria-label={`Delete coupon ${c.code}`}
            className="p-1.5 text-[#78857F] hover:text-[#D94B45] hover:bg-[#D94B45]/10 rounded-lg transition-colors disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      )
    },
    [toggleCoupon, deleteCoupon, handleDeleteCoupon]
  )

  const colDefs = useMemo<ColDef<Coupon>[]>(() => {
    return [
      {
        headerName: 'Code',
        field: 'code',
        flex: 1.2,
        minWidth: 120,
        cellRenderer: CodeCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Description',
        field: 'description',
        flex: 1.8,
        minWidth: 150,
        valueGetter: (params) => params.data?.description || '—',
        cellRenderer: DescriptionCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Discount',
        field: 'discountValue',
        flex: 1.1,
        minWidth: 110,
        cellRenderer: DiscountCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agNumberColumnFilter',
      },
      {
        headerName: 'Min Order',
        field: 'minOrderValue',
        flex: 1,
        minWidth: 100,
        cellRenderer: MinOrderCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agNumberColumnFilter',
      },
      {
        headerName: 'Uses',
        field: 'usedCount',
        flex: 1,
        minWidth: 90,
        cellRenderer: UsesCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agNumberColumnFilter',
      },
      {
        headerName: 'Expires',
        field: 'expiresAt',
        flex: 1,
        minWidth: 110,
        cellRenderer: ExpiresCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agDateColumnFilter',
      },
      {
        headerName: 'Status',
        field: 'isActive',
        flex: 1,
        minWidth: 110,
        cellRenderer: StatusCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Action',
        width: 150,
        pinned: 'right',
        sortable: false,
        filter: false,
        resizable: false,
        cellClass: 'flex items-center justify-end',
        headerClass: 'text-right',
        cellRenderer: ActionCellRenderer,
      },
    ]
  }, [
    CodeCellRenderer,
    DescriptionCellRenderer,
    DiscountCellRenderer,
    MinOrderCellRenderer,
    UsesCellRenderer,
    ExpiresCellRenderer,
    StatusCellRenderer,
    ActionCellRenderer,
  ])

  const defaultColDef = useMemo<ColDef>(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      floatingFilter: showFloatingFilters,
      cellClass: 'flex items-center',
    }),
    [showFloatingFilters]
  )

  return (
    <div className="min-h-screen bg-[#D0DDD4]">
      <Header title="Coupons" onMenuClick={() => setDrawerOpen(true)} />

      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className={`${microgrammaBold.className} font-bold text-[1.125rem] text-[#2A2720]`}>
            Coupon List
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setValidationResult(null)
                setValidationError(null)
                setShowValidator(true)
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#D5E24A] bg-[#101817] hover:bg-[#2A2720] transition-all shadow-xs"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Test Coupon</span>
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] transition-all shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>Add Coupon</span>
            </button>
          </div>
        </div>

        {/* KPI cards — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <KpiCard
            title="Total Coupons"
            value={total}
            icon={Ticket}
            subtitle="Platform Total"
            isLoading={isLoading}
          />
          <KpiCard
            title="Active Coupons"
            value={activeCount}
            icon={CheckCircle2}
            variant="emerald"
            subtitle="Ready for checkout"
            isLoading={isLoading}
          />
          <KpiCard
            title="Expired Coupons"
            value={expiredCount}
            icon={Clock}
            variant="amber"
            subtitle="Past validity date"
            isLoading={isLoading}
          />
          <KpiCard
            title="Total Redemptions"
            value={totalUses}
            icon={TrendingUp}
            subtitle="Lifetime claimed"
            isLoading={isLoading}
          />
        </div>

        {/* Filter tabs + table */}
        <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-5 shadow-xs space-y-4">
          {/* Scoped CSS enforcing vertical Y-axis centering */}
          <style>{`
            .ag-grid-coupons .ag-cell {
              display: flex !important;
              align-items: center !important;
            }
            .ag-grid-coupons .ag-cell-wrapper {
              display: flex !important;
              align-items: center !important;
              height: 100% !important;
              width: 100% !important;
            }
            .ag-grid-coupons .ag-cell-value {
              display: flex !important;
              align-items: center !important;
              height: 100% !important;
              width: 100% !important;
            }
            .ag-grid-coupons .ag-react-container {
              display: flex !important;
              align-items: center !important;
              height: 100% !important;
              width: 100% !important;
            }
            .ag-grid-coupons .ag-header-cell-label {
              display: flex !important;
              align-items: center !important;
              height: 100% !important;
            }
          `}</style>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex bg-[#EAF2EF] border border-[#A3B197]/60 rounded-2xl p-1.5 text-xs font-semibold overflow-x-auto gap-1">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    activeTab === tab ? 'bg-[#101817] text-[#D5E24A] shadow-xs' : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
                  }`}
                >
                  {tab === 'All Coupons' ? `All Coupons (${total})` : tab}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#78857F]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search coupon code..."
                  className="pl-9 pr-3 py-2 rounded-xl bg-white border border-[#A3B197] text-xs text-[#263431] placeholder:text-[#78857F] outline-none w-48 focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50"
                />
              </div>

              <button
                onClick={() => setShowFloatingFilters((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  showFloatingFilters
                    ? 'bg-[#D5E24A]/40 border-[#2A2720] text-[#2A2720]'
                    : 'text-[#2A2720] hover:bg-[#EAF2EF] border-[#A3B197]'
                }`}
                title="Toggle column filters"
                type="button"
              >
                <Filter className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={handleExportCsv}
                disabled={!coupons?.length}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#A3B197] text-xs font-semibold text-[#2A2720] hover:bg-[#EAF2EF] disabled:opacity-50 transition-colors"
                title="Export coupons to CSV"
                type="button"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          <div
            className="ag-grid-coupons w-full rounded-xl overflow-hidden border border-[#A3B197]/60"
            style={{ height: '520px' }}
          >
            <AgGridReact<Coupon>
              ref={gridRef}
              theme={obparkGridTheme}
              rowData={filtered}
              columnDefs={colDefs}
              defaultColDef={defaultColDef}
              quickFilterText={search}
              pagination={true}
              paginationPageSize={10}
              paginationPageSizeSelector={[10, 20, 50]}
              rowHeight={48}
              headerHeight={36}
              loading={isLoading}
              animateRows={true}
              enableCellTextSelection={true}
              overlayNoRowsTemplate="<div class='p-8 text-center text-[#78857F] text-sm'>No coupons found</div>"
              overlayLoadingTemplate="<div class='p-8 text-center text-[#2A2720] text-sm font-medium'>Loading coupons...</div>"
            />
          </div>
        </div>
      </div>

      {/* Create coupon modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#101817]/60 backdrop-blur-xs" onClick={() => setShowForm(false)} />
          <div className="relative w-full max-w-md bg-white border border-[#A3B197]/60 rounded-2xl p-6 space-y-5 shadow-xl z-10 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <h2 className={`${microgrammaBold.className} font-bold text-lg text-[#2A2720]`}>
                Create Coupon
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1 text-[#78857F] hover:text-[#2A2720] rounded-lg hover:bg-[#EAF2EF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Coupon Code</label>
                <input
                  {...register('code', { required: true })}
                  placeholder="OBRIVE100"
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none uppercase font-mono tracking-wider focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Description</label>
                <input
                  {...register('description')}
                  placeholder="₹100 off on orders above ₹500"
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Discount Type</label>
                  <select
                    {...register('discountType')}
                    className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  >
                    <option value="FLAT">Flat (₹)</option>
                    <option value="PERCENTAGE">Percentage (%)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-[#263431] mb-1.5 block">
                    {discountType === 'FLAT' ? 'Amount (₹)' : 'Percentage (%)'}
                  </label>
                  <input
                    type="number"
                    step="any"
                    {...register('discountValue', { required: true })}
                    placeholder={discountType === 'FLAT' ? '100' : '10'}
                    className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Min Order Value (₹)</label>
                  <input
                    type="number"
                    step="any"
                    {...register('minOrderValue')}
                    placeholder="500"
                    className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Max Uses</label>
                  <input
                    type="number"
                    {...register('maxUses')}
                    placeholder="Unlimited"
                    className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-[#263431] mb-1.5 block">Expiry Date</label>
                <input
                  type="date"
                  {...register('expiresAt')}
                  className="w-full px-3 py-2 rounded-lg border border-[#A3B197] text-sm text-[#263431] outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]"
                />
              </div>

              {createCoupon.isError && (
                <p className="text-xs text-[#D94B45]">
                  Something went wrong — check that the code isn&apos;t already in use.
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={createCoupon.isPending}
                  className="flex-1 py-2.5 rounded-lg text-sm text-[#2A2720] bg-[#D5E24A] hover:bg-[#C6D43B] font-bold flex items-center justify-center gap-2 disabled:opacity-60 transition-colors shadow-xs"
                >
                  {createCoupon.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {createCoupon.isPending ? 'Creating...' : 'Create Coupon'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2.5 rounded-lg text-sm border border-[#A3B197] font-medium text-[#263431] hover:bg-[#EAF2EF] transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showValidator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-[#A3B197]/60 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
                Test Coupon Code
              </h3>
              <button
                type="button"
                onClick={() => setShowValidator(false)}
                className="text-xs text-[#78857F] hover:text-[#2A2720]"
              >
                Close
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                validateCoupon.mutate({
                  code: testCode.trim().toUpperCase(),
                  subtotal: Number(testSubtotal) || 0,
                })
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Coupon Code</label>
                <input
                  required
                  value={testCode}
                  onChange={(e) => setTestCode(e.target.value.toUpperCase())}
                  placeholder="WELCOME10"
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">
                  Order Subtotal (₹)
                </label>
                <input
                  required
                  type="number"
                  min={0}
                  value={testSubtotal}
                  onChange={(e) => setTestSubtotal(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              {validationError && (
                <p className="text-xs text-[#D94B45] bg-[#D94B45]/10 border border-[#D94B45]/30 rounded-lg p-2.5">
                  {validationError}
                </p>
              )}
              {validationResult && (
                <div className="bg-[#23865A]/10 border border-[#23865A]/30 rounded-lg p-3 space-y-1 text-xs text-[#263431]">
                  <p className="font-bold text-[#23865A]">
                    Coupon {validationResult.code} is valid!
                  </p>
                  <p>
                    Discount: <span className="font-mono font-bold">-₹{validationResult.discount}</span>
                  </p>
                  <p>
                    Final Total: <span className="font-mono font-bold">₹{validationResult.finalTotal}</span>
                  </p>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowValidator(false)}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={validateCoupon.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-[#101817] text-[#D5E24A] rounded-lg hover:bg-[#2A2720]"
                >
                  {validateCoupon.isPending ? 'Checking...' : 'Validate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
