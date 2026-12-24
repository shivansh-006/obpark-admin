'use client'

import { useState, useMemo, useRef, useCallback } from 'react'
import {
  MoreVertical,
  Search,
  Filter,
  ArrowUpDown,
  MoreHorizontal,
  Plus,
  Download,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
} from 'ag-grid-community'
import { AgGridReact, CustomCellRendererProps } from 'ag-grid-react'
import { microgrammaBold } from '@/lib/fonts'
import { createObparkGridTheme } from '@/lib/theme'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import { useTransactions, useTransactionSummary } from '@/hooks/useTransactions'

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule])

// Custom AG Grid theme matching OBPARK INC board palette
const obparkGridTheme = createObparkGridTheme({
  headerFontSize: 12,
  fontSize: 12,
  rowHeight: 48,
  headerHeight: 40,
})

const TABS = ['All order', 'Complete', 'Pending', 'Failed', 'Cancelled', 'Refunded']

interface TransactionItem {
  id: string
  customerId?: string
  name: string
  date: string
  total: number
  method: string
  status: string
}

export default function TransactionsPage() {
  const [activeTab, setActiveTab] = useState('All order')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [showFloatingFilters, setShowFloatingFilters] = useState(false)
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null)
  const [showAddMethod, setShowAddMethod] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState({
    label: 'Razorpay / UPI Gateway',
    last4: '2345',
    holder: 'OBPARK Merchant',
  })
  const [methodForm, setMethodForm] = useState({ label: '', last4: '', holder: '' })
  const gridRef = useRef<AgGridReact<TransactionItem>>(null)

  const { data: summary, isLoading: isSummaryLoading, isFetching: isSummaryFetching, refetch: refetchSummary } = useTransactionSummary()
  const { data, isLoading, isError, isFetching: isTxFetching, refetch: refetchTransactions } = useTransactions()
  const isRefreshing = isSummaryFetching || isTxFetching
  const handleRefresh = useCallback(async () => {
    await Promise.all([refetchTransactions(), refetchSummary()])
  }, [refetchTransactions, refetchSummary])
  const transactions = (data?.transactions ?? []) as TransactionItem[]

  const filtered = useMemo(() => {
    return transactions
      .filter((t) => activeTab === 'All order' || t.status === activeTab)
      .filter((t) => !search.trim() || t.name?.toLowerCase().includes(search.toLowerCase()))
  }, [transactions, activeTab, search])

  const handleExportCsv = useCallback(() => {
    gridRef.current?.api.exportDataAsCsv({
      fileName: `obpark_transactions_${new Date().toISOString().slice(0, 10)}.csv`,
    })
  }, [])

  // Cell Renderers with strict Y-axis vertical centering
  const CustomerIdCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const t = props.data
    const id = t?.customerId?.slice(0, 8) ?? '—'
    return (
      <div className="flex items-center w-full h-full">
        <span className="font-mono text-xs text-[#263431] bg-[#EAF2EF] px-2 py-0.5 rounded border border-[#A3B197]/60 truncate">
          {id}
        </span>
      </div>
    )
  }, [])

  const NameCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const name = props.value || '—'
    return (
      <div className="flex items-center w-full h-full font-semibold text-[#263431] text-sm truncate" title={name}>
        {name}
      </div>
    )
  }, [])

  const DateCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const val = props.value
    const d = val ? new Date(val).toLocaleDateString('en-IN') : '—'
    return (
      <div className="flex items-center w-full h-full text-[#78857F] font-mono text-sm">
        {d}
      </div>
    )
  }, [])

  const TotalCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const num = Number(props.value ?? 0)
    return (
      <div className="flex items-center w-full h-full font-bold text-[#263431] font-mono text-sm">
        ₹{num.toLocaleString('en-IN')}
      </div>
    )
  }, [])

  const MethodCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const m = props.value || '—'
    return (
      <div className="flex items-center w-full h-full text-[#263431] text-sm">
        {m}
      </div>
    )
  }, [])

  const StatusCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const status = props.value || 'Pending'
    const isComplete = status === 'Complete'
    const isPending = status === 'Pending'

    const dotColor = isComplete
      ? 'bg-[#23865A]'
      : isPending
      ? 'bg-[#E99A35]'
      : 'bg-[#D94B45]'

    const badgeStyle = isComplete
      ? 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30'
      : isPending
      ? 'bg-[#E99A35]/12 text-[#E99A35] border-[#E99A35]/30'
      : 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30'

    return (
      <div className="flex items-center w-full h-full">
        <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold border ${badgeStyle}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
          {status}
        </span>
      </div>
    )
  }, [])

  const ActionCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    return (
      <div className="flex items-center justify-center w-full h-full">
        <button
          onClick={() => props.data && setSelectedTx(props.data)}
          className="text-[#2A2720] hover:text-[#101817] text-xs font-semibold hover:underline"
          type="button"
        >
          View Details
        </button>
      </div>
    )
  }, [])

  const colDefs = useMemo<ColDef<TransactionItem>[]>(() => {
    return [
      {
        headerName: 'Customer Id',
        field: 'customerId',
        flex: 1.1,
        minWidth: 120,
        cellRenderer: CustomerIdCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Name',
        field: 'name',
        flex: 1.5,
        minWidth: 150,
        cellRenderer: NameCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Date',
        field: 'date',
        flex: 1,
        minWidth: 110,
        cellRenderer: DateCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agDateColumnFilter',
      },
      {
        headerName: 'Total',
        field: 'total',
        flex: 1.1,
        minWidth: 110,
        cellRenderer: TotalCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agNumberColumnFilter',
      },
      {
        headerName: 'Method',
        field: 'method',
        flex: 1.1,
        minWidth: 110,
        cellRenderer: MethodCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Status',
        field: 'status',
        flex: 1.1,
        minWidth: 115,
        cellRenderer: StatusCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Action',
        width: 110,
        pinned: 'right',
        sortable: false,
        filter: false,
        resizable: false,
        cellClass: 'flex items-center justify-center',
        headerClass: 'text-center',
        cellRenderer: ActionCellRenderer,
      },
    ]
  }, [
    CustomerIdCellRenderer,
    NameCellRenderer,
    DateCellRenderer,
    TotalCellRenderer,
    MethodCellRenderer,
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
      <Header title="Transactions" onMenuClick={() => setDrawerOpen(true)} />

      <div className="p-6 space-y-6">
        {/* KPI cards + Payment method — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            <KpiCard
              title="Total Revenue"
              value={summary ? `₹${summary.totalRevenue.toLocaleString('en-IN')}` : '—'}
              icon={TrendingUp}
              isLoading={isSummaryLoading}
              subtitle="All settled volume"
            />
            <KpiCard
              title="Completed Transactions"
              value={summary?.completed ?? '—'}
              icon={CheckCircle2}
              isLoading={isSummaryLoading}
              subtitle="Successful captures"
            />
            <KpiCard
              title="Pending Transactions"
              value={summary?.pending ?? '—'}
              icon={Clock}
              variant="amber"
              isLoading={isSummaryLoading}
              subtitle="Gateway processing"
            />
            <KpiCard
              title="Failed Transactions"
              value={summary?.failed ?? '—'}
              icon={AlertCircle}
              variant="rose"
              isLoading={isSummaryLoading}
              subtitle="Declined / expired"
            />
          </div>

          {/* Payment Method card */}
          <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-5 shadow-xs hover:border-[#2A2720]/30 transition-all">
            <div className="flex items-center justify-between mb-3">
              <p className={`${microgrammaBold.className} font-bold text-[#2A2720] text-[1rem]`}>Payment Method</p>
              <MoreVertical className="h-4 w-4 text-[#78857F]" />
            </div>
            <div className="rounded-xl p-4 text-white mb-3 border border-[#2A2720]" style={{ background: 'linear-gradient(135deg, #101817 0%, #2A2720 100%)' }}>
              <p className="text-xs text-[#D5E24A] font-semibold mb-4">{paymentMethod.label}</p>
              <p className="text-lg tracking-widest mb-3 font-mono text-white">•••• •••• •••• {paymentMethod.last4}</p>
              <div className="flex justify-between text-xs">
                <span className="font-michroma text-white/90">{paymentMethod.holder}</span>
                <span className="bg-[#D5E24A] text-[#2A2720] px-2 py-0.5 rounded text-[10px] font-bold">Active (Demo)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setMethodForm({ ...paymentMethod })
                setShowAddMethod(true)
              }}
              className="w-full py-2.5 rounded-xl border border-[#A3B197] bg-[#D5E24A] hover:bg-[#C6D43B] text-xs font-bold text-[#2A2720] transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
            >
              <Plus className="h-4 w-4" /> Add Payment Method
            </button>
          </div>
        </div>

        {/* Filter tabs + table */}
        <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-5 shadow-xs space-y-4">
          {/* Scoped CSS enforcing vertical Y-axis centering */}
          <style>{`
            .ag-grid-transactions .ag-cell {
              display: flex !important;
              align-items: center !important;
            }
            .ag-grid-transactions .ag-cell-wrapper {
              display: flex !important;
              align-items: center !important;
              height: 100% !important;
              width: 100% !important;
            }
            .ag-grid-transactions .ag-cell-value {
              display: flex !important;
              align-items: center !important;
              height: 100% !important;
              width: 100% !important;
            }
            .ag-grid-transactions .ag-react-container {
              display: flex !important;
              align-items: center !important;
              height: 100% !important;
              width: 100% !important;
            }
            .ag-grid-transactions .ag-header-cell-label {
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
                  {tab}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#78857F]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search payment history..."
                  className="pl-9 pr-3 py-2 rounded-xl bg-white border border-[#A3B197] text-xs text-[#263431] placeholder:text-[#78857F] outline-none w-48 focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50"
                />
              </div>

              <button
                onClick={() => setShowFloatingFilters((prev) => !prev)}
                className={`p-2 rounded-xl border border-[#A3B197] text-[#2A2720] hover:bg-[#EAF2EF] transition-colors ${
                  showFloatingFilters ? 'bg-[#D5E24A]/40 border-[#2A2720] text-[#2A2720]' : 'bg-white'
                }`}
                title="Toggle column filters"
                type="button"
              >
                <Filter className="h-4 w-4" />
              </button>

              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A3B197] bg-white text-xs font-medium text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50 transition-colors"
                title="Refresh transactions directly from database"
                type="button"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </button>

              <button
                onClick={handleExportCsv}
                disabled={!filtered.length}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A3B197] text-xs font-medium text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50 transition-colors"
                title="Export transactions to CSV"
                type="button"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          <div
            className="ag-grid-transactions w-full rounded-xl overflow-hidden border border-[#A3B197]/60"
            style={{ height: '520px' }}
          >
            <style jsx global>{`
              .ag-grid-transactions .ag-cell,
              .ag-grid-transactions .ag-cell-wrapper,
              .ag-grid-transactions .ag-cell-value,
              .ag-grid-transactions .ag-react-container,
              .ag-grid-transactions .ag-header-cell-label {
                display: flex !important;
                align-items: center !important;
                height: 100% !important;
              }
            `}</style>
            <AgGridReact<TransactionItem>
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
              overlayNoRowsTemplate="<div class='p-8 text-center text-[#78857F] text-sm'>No transactions found</div>"
              overlayLoadingTemplate="<div class='p-8 text-center text-[#2A2720] text-sm font-medium'>Loading transactions...</div>"
            />
          </div>
        </div>
      </div>

      {/* Transaction Details Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-[#A3B197]/60 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
                Transaction Details
              </h3>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="text-xs text-[#78857F] hover:text-[#2A2720]"
              >
                Close
              </button>
            </div>
            <div className="space-y-2 text-xs text-[#263431]">
              <div className="flex justify-between py-1.5 border-b border-[#A3B197]/30">
                <span className="text-[#78857F]">Customer</span>
                <span className="font-semibold">{selectedTx.name || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#A3B197]/30">
                <span className="text-[#78857F]">Date</span>
                <span className="font-mono">{selectedTx.date || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#A3B197]/30">
                <span className="text-[#78857F]">Method</span>
                <span className="font-semibold">{selectedTx.method || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#A3B197]/30">
                <span className="text-[#78857F]">Status</span>
                <span className="font-bold text-[#2A2720]">{selectedTx.status}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#78857F]">Amount</span>
                <span className="font-mono font-bold text-[#2A2720]">
                  ₹{Number(selectedTx.total || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Payment Method Modal (Demo local state) */}
      {showAddMethod && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-[#A3B197]/60 shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
              Update Payment Method (Demo)
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                setPaymentMethod({
                  label: methodForm.label.trim() || 'Razorpay / UPI Gateway',
                  last4: methodForm.last4.trim().slice(-4) || '2345',
                  holder: methodForm.holder.trim() || 'OBPARK Merchant',
                })
                setShowAddMethod(false)
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Gateway Label</label>
                <input
                  value={methodForm.label}
                  onChange={(e) => setMethodForm((p) => ({ ...p, label: e.target.value }))}
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Last 4 Digits</label>
                <input
                  maxLength={4}
                  value={methodForm.last4}
                  onChange={(e) => setMethodForm((p) => ({ ...p, last4: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Account Holder</label>
                <input
                  value={methodForm.holder}
                  onChange={(e) => setMethodForm((p) => ({ ...p, holder: e.target.value }))}
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={() => setShowAddMethod(false)}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-bold bg-[#101817] text-[#D5E24A] rounded-lg hover:bg-[#2A2720]"
                >
                  Save Method
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
