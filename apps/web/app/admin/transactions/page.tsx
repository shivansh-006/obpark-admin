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
} from 'lucide-react'
import {
  ColDef,
  ModuleRegistry,
  AllCommunityModule,
  themeQuartz,
  GridReadyEvent,
} from 'ag-grid-community'
import { AgGridReact, CustomCellRendererProps } from 'ag-grid-react'
import { microgrammaBold } from '@/lib/fonts'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import { useTransactions, useTransactionSummary } from '@/hooks/useTransactions'

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule])

// Custom AG Grid theme matching OBPARK branding
const obparkGridTheme = themeQuartz.withParams({
  accentColor: '#074139',
  headerBackgroundColor: '#E6F5F2',
  headerTextColor: '#074139',
  headerFontWeight: 700,
  headerFontSize: 12,
  fontSize: 12,
  borderColor: '#CAEDE6',
  borderRadius: 12,
  browserColorScheme: 'light',
  rowHoverColor: '#F0FAF5',
  selectedRowBackgroundColor: '#E6F5F2',
  rowHeight: 48,
  headerHeight: 40,
})

const TABS = ['All order', 'Complete', 'Pending', 'Failed']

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
  const gridRef = useRef<AgGridReact<TransactionItem>>(null)

  const { data: summary, isLoading: isSummaryLoading } = useTransactionSummary()
  const { data, isLoading, isError } = useTransactions()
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
    const id = t?.customerId?.slice(0, 8) ?? 'â€”'
    return (
      <div className="flex items-center w-full h-full">
        <span className="font-mono text-xs text-gray-700 bg-gray-100 px-2 py-0.5 rounded border border-gray-200 truncate">
          {id}
        </span>
      </div>
    )
  }, [])

  const NameCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const name = props.value || 'â€”'
    return (
      <div className="flex items-center w-full h-full font-semibold text-gray-800 text-sm truncate" title={name}>
        {name}
      </div>
    )
  }, [])

  const DateCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const val = props.value
    const d = val ? new Date(val).toLocaleDateString('en-IN') : 'â€”'
    return (
      <div className="flex items-center w-full h-full text-gray-600 font-mono text-sm">
        {d}
      </div>
    )
  }, [])

  const TotalCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const num = Number(props.value ?? 0)
    return (
      <div className="flex items-center w-full h-full font-bold text-gray-800 font-mono text-sm">
        â‚¹{num.toLocaleString('en-IN')}
      </div>
    )
  }, [])

  const MethodCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const m = props.value || 'â€”'
    return (
      <div className="flex items-center w-full h-full text-gray-700 text-sm">
        {m}
      </div>
    )
  }, [])

  const StatusCellRenderer = useCallback((props: CustomCellRendererProps<TransactionItem>) => {
    const status = props.value || 'Pending'
    const isComplete = status === 'Complete'
    const isPending = status === 'Pending'

    const dotColor = isComplete
      ? 'bg-emerald-500'
      : isPending
      ? 'bg-amber-500'
      : 'bg-rose-500'

    const badgeStyle = isComplete
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : isPending
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-rose-50 text-rose-700 border-rose-200'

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
          onClick={() => {}}
          className="text-[#074139] hover:text-[#052e28] text-xs font-semibold hover:underline"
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
    <div className="min-h-screen bg-[#FAFBFC]">
      <Header title="Transactions" onMenuClick={() => setDrawerOpen(true)} />

      <div className="p-6 space-y-6">
        {/* KPI cards + Payment method â€” fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            <KpiCard
              title="Total Revenue"
              value={summary ? `â‚¹${summary.totalRevenue.toLocaleString('en-IN')}` : 'â€”'}
              icon={TrendingUp}
              isLoading={isSummaryLoading}
              subtitle="All settled volume"
            />
            <KpiCard
              title="Completed Transactions"
              value={summary?.completed ?? 'â€”'}
              icon={CheckCircle2}
              isLoading={isSummaryLoading}
              subtitle="Successful captures"
            />
            <KpiCard
              title="Pending Transactions"
              value={summary?.pending ?? 'â€”'}
              icon={Clock}
              isLoading={isSummaryLoading}
              subtitle="Gateway processing"
            />
            <KpiCard
              title="Failed Transactions"
              value={summary?.failed ?? 'â€”'}
              icon={AlertCircle}
              variant="rose"
              isLoading={isSummaryLoading}
              subtitle="Declined / expired"
            />
          </div>

          {/* Payment Method card */}
          <div className="bg-white border border-[#CAEDE6]/60 rounded-2xl p-5 shadow-xs hover:border-[#074139]/20 transition-all">
            <div className="flex items-center justify-between mb-3">
              <p className={`${microgrammaBold.className} font-bold text-[#074139] text-[1rem]`}>Payment Method</p>
              <MoreVertical className="h-4 w-4 text-gray-300" />
            </div>
            <div className="rounded-xl p-4 text-white mb-3" style={{ background: 'linear-gradient(135deg, #074139, #0f6b5c)' }}>
              <p className="text-xs opacity-80 mb-4">Razorpay / UPI Gateway</p>
              <p className="text-lg tracking-widest mb-3 font-mono">â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ â€¢â€¢â€¢â€¢ 2345</p>
              <div className="flex justify-between text-xs">
                <span className="font-michroma">OBPark Merchant</span>
                <span className="bg-[#E6F5F2] text-[#074139] px-2 py-0.5 rounded text-[10px] font-bold">Active</span>
              </div>
            </div>
            <button className="w-full py-2.5 rounded-xl border border-[#CAEDE6] bg-[#E6F5F2] hover:bg-[#d6f0ea] text-xs font-semibold text-[#074139] transition-colors flex items-center justify-center gap-1.5 shadow-2xs">
              <Plus className="h-4 w-4" /> Add Payment Method
            </button>
          </div>
        </div>

        {/* Filter tabs + table */}
        <div className="bg-white border border-[#CAEDE6]/60 rounded-2xl p-5 shadow-xs space-y-4">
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
            <div className="flex bg-[#E6F5F2]/80 border border-[#CAEDE6] rounded-2xl p-1.5 text-xs font-semibold overflow-x-auto gap-1">
              {TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                    activeTab === tab ? 'bg-[#074139] text-white shadow-xs' : 'text-[#074139]/70 hover:text-[#074139] hover:bg-white/60'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search payment history..."
                  className="pl-9 pr-3 py-2 rounded-xl bg-white border border-[#CAEDE6] text-xs outline-none w-48 focus:border-[#074139] focus:ring-2 focus:ring-[#074139]/10"
                />
              </div>

              <button
                onClick={() => setShowFloatingFilters((prev) => !prev)}
                className={`p-2 rounded-xl border border-[#CAEDE6] text-[#074139] hover:bg-[#E6F5F2] transition-colors ${
                  showFloatingFilters ? 'bg-[#E6F5F2] border-[#074139] text-[#074139]' : 'bg-white'
                }`}
                title="Toggle column filters"
                type="button"
              >
                <Filter className="h-4 w-4" />
              </button>

              <button
                onClick={handleExportCsv}
                disabled={!filtered.length}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                title="Export transactions to CSV"
                type="button"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
          </div>

          <div
            className="ag-grid-transactions w-full rounded-xl overflow-hidden border border-gray-200"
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
              overlayNoRowsTemplate="<div class='p-8 text-center text-gray-400 text-sm'>No transactions found</div>"
              overlayLoadingTemplate="<div class='p-8 text-center text-emerald-800 text-sm font-medium'>Loading transactions...</div>"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
