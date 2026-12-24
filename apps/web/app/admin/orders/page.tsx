'use client'

import { useState, useMemo, useRef, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, getBaseUrl, refreshSessionSingleFlight } from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import {
  Plus,
  MoreVertical,
  Search,
  Filter,
  ArrowUpDown,
  MoreHorizontal,
  ChevronDown,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Download,
  BarChart3,
  Table as TableIcon,
  ShoppingBag,
  Clock,
  RefreshCw,
  FileText,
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
import { OrderOverview } from '@/components/admin/orders/OrderOverview'

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule])

// Custom AG Grid theme matching OBPARK INC board palette
const obparkGridTheme = createObparkGridTheme({
  headerFontSize: 11.5,
  fontSize: 11.5,
  rowHeight: 52,
  headerHeight: 36,
})

interface AdminOrder {
  id: string
  orderNumber?: string
  status: string
  total: number
  totalAmount?: number
  createdAt: string
  user?: { firstName?: string; lastName?: string; email: string }
  customerName?: string
  email?: string
  shippingAddress?: any
  items: { productName: string; quantity: number }[]
  payment?: { status: string } | null
  paymentStatus?: string
}

function formatDeliveryAddress(raw: any): string {
  if (!raw) return '—'
  let addr = raw
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return '—'
    try {
      addr = JSON.parse(trimmed)
    } catch {
      return trimmed
    }
  }
  if (!addr || typeof addr !== 'object') return '—'
  const parts = [
    addr.streetAddress || addr.addressLine1 || addr.line1 || addr.address,
    addr.apartmentSuite || addr.addressLine2 || addr.line2 || addr.apartment,
    addr.city,
    addr.state,
    addr.zipCode || addr.postalCode || addr.pincode,
    addr.country,
  ]
    .map((p) => (typeof p === 'string' ? p.trim() : p))
    .filter(Boolean)
  return parts.join(', ') || 'Address not specified'
}

const TABS: { key: string; label: string }[] = [
  { key: 'ALL', label: 'All orders' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PROCESSING', label: 'Processing' },
  { key: 'PARTIALLY_SHIPPED', label: 'Partially Shipped' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: 'REFUNDED', label: 'Refunded' },
]

const STATUS_TO_TAB: Record<string, string> = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  PROCESSING: 'PROCESSING',
  PARTIALLY_SHIPPED: 'PARTIALLY_SHIPPED',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
  // Legacy aliases from older links/cards
  Pending: 'PENDING',
  Completed: 'DELIVERED',
  Canceled: 'CANCELLED',
  Cancelled: 'CANCELLED',
}

const STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'PARTIALLY_SHIPPED', label: 'Partially Shipped' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REFUNDED', label: 'Refunded' },
]

const STATUS_BADGE_STYLE: Record<string, string> = {
  CONFIRMED: 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30 hover:bg-[#23865A]/20',
  PROCESSING: 'bg-[#EAF2EF] text-[#263431] border-[#A3B197] hover:bg-[#D0DDD4]/50',
  PARTIALLY_SHIPPED: 'bg-[#839D92]/20 text-[#263431] border-[#839D92]/50 hover:bg-[#839D92]/30',
  SHIPPED: 'bg-[#D5E24A]/35 text-[#2A2720] border-[#A3B197] hover:bg-[#D5E24A]/50',
  DELIVERED: 'bg-[#23865A]/15 text-[#23865A] border-[#23865A]/40 hover:bg-[#23865A]/25',
  PENDING: 'bg-[#E99A35]/12 text-[#E99A35] border-[#E99A35]/30 hover:bg-[#E99A35]/20',
  CANCELLED: 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30 hover:bg-[#D94B45]/20',
  REFUNDED: 'bg-[#EAF2EF] text-[#78857F] border-[#A3B197]/60 hover:bg-[#D0DDD4]/40',
}

export default function OrdersPage() {
  const queryClient = useQueryClient()
  const [mainTab, setMainTab] = useState<'overview' | 'table'>('overview')
  const [activeTab, setActiveTab] = useState('ALL')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showFloatingFilters, setShowFloatingFilters] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null)
  const gridRef = useRef<AgGridReact<AdminOrder>>(null)

  const handleDownloadInvoice = useCallback(async (order: AdminOrder) => {
    setDownloadingInvoiceId(order.id)
    try {
      const baseUrl = getBaseUrl()
      const doFetch = (token: string | null) =>
        fetch(`${baseUrl}/admin/orders/${order.id}/invoice`, {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
          headers: {
            'X-Requested-With': 'XMLHttpRequest',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        })
      let res = await doFetch(useAuthStore.getState().accessToken)
      if (res.status === 401) {
        await refreshSessionSingleFlight()
        res = await doFetch(useAuthStore.getState().accessToken)
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: 'Failed to download invoice' }))
        throw new Error(err.message || 'Failed to download invoice')
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const safeNum = (order.orderNumber || order.id.slice(-8)).replace(/[^A-Za-z0-9_-]/g, '')
      link.href = url
      link.download = `INV-${safeNum}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      setToast({ type: 'error', message: err?.message || 'Failed to download invoice PDF' })
      setTimeout(() => setToast(null), 5000)
    } finally {
      setDownloadingInvoiceId(null)
    }
  }, [])

  const handleSwitchToTable = (statusFilter?: string) => {
    setMainTab('table')
    if (statusFilter) {
      const mappedTab = STATUS_TO_TAB[statusFilter] || 'ALL'
      setActiveTab(mappedTab)
    }
  }

  const { data: dash, refetch: refetchDash, isFetching: isFetchingDash } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => api.get<{ totalOrders: number; pendingOrders: number }>('/admin/dashboard'),
  })

  const { data: counts, refetch: refetchCounts, isFetching: isFetchingCounts } = useQuery({
    queryKey: ['admin', 'orders', 'counts'],
    queryFn: () => api.get<{ newOrders: number; completed: number; canceled: number; byStatus?: Record<string, number> }>('/admin/orders/counts'),
  })

  const { data, isLoading, isFetching: isFetchingOrders, refetch: refetchOrders } = useQuery({
    queryKey: ['admin', 'orders'],
    queryFn: () =>
      api.get<{ orders: AdminOrder[]; total: number }>(
        `/admin/orders?limit=1000`,
      ),
  })

  const isRefreshing = isFetchingOrders || isFetchingCounts || isFetchingDash

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetchOrders(), refetchCounts(), refetchDash()])
  }, [refetchOrders, refetchCounts, refetchDash])

  const tabCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: data?.total ?? data?.orders?.length ?? 0 }
    for (const o of data?.orders ?? []) {
      map[o.status] = (map[o.status] || 0) + 1
    }
    return map
  }, [data?.orders, data?.total])

  const updateStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: string }) => {
      setUpdatingOrderId(orderId)
      return api.patch(`/admin/orders/${orderId}/status`, { status })
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders', 'counts'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      setToast({
        type: 'success',
        message: `Order #${variables.orderId.slice(-6).toUpperCase()} status updated to ${variables.status}`,
      })
      setTimeout(() => setToast(null), 4000)
    },
    onError: (err: any) => {
      setToast({
        type: 'error',
        message: err?.message || 'Failed to update order status',
      })
      setTimeout(() => setToast(null), 5000)
    },
    onSettled: () => {
      setUpdatingOrderId(null)
    },
  })

  const filteredOrders = useMemo(() => {
    return (data?.orders ?? []).filter((o) => {
      const matchesTab = activeTab === 'ALL' ? true : o.status === activeTab
      if (!matchesTab) return false

      if (!searchQuery.trim()) return true
      const q = searchQuery.toLowerCase()
      const idMatch = o.id.toLowerCase().includes(q)
      const orderNumMatch = o.orderNumber?.toLowerCase().includes(q)
      const productMatch = o.items?.some((i) => i.productName?.toLowerCase().includes(q))
      const customerMatch =
        o.customerName?.toLowerCase().includes(q) ||
        o.email?.toLowerCase().includes(q) ||
        o.user?.email?.toLowerCase().includes(q)
      const addressMatch = formatDeliveryAddress(o.shippingAddress).toLowerCase().includes(q)
      return idMatch || orderNumMatch || productMatch || customerMatch || addressMatch
    })
  }, [data?.orders, activeTab, searchQuery])

  const handleExportCsv = useCallback(() => {
    gridRef.current?.api.exportDataAsCsv({
      fileName: `obpark_orders_${new Date().toISOString().slice(0, 10)}.csv`,
      processCellCallback: (params) => {
        const colId = params.column.getColId()
        const order = params.node?.data
        if (colId === 'shippingAddress') {
          return formatDeliveryAddress(order?.shippingAddress ?? params.value)
        }
        if (colId === 'orderNumber') {
          return order?.orderNumber || (order?.id ? `#${order.id.slice(-6).toUpperCase()}` : '')
        }
        if (colId === 'createdAt' && params.value) {
          return new Date(params.value).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
          })
        }
        if (colId === 'total' && params.value !== undefined && params.value !== null) {
          return Number(params.value).toFixed(2)
        }
        if (colId === 'paymentStatus') {
          const isPaid =
            order?.payment?.status === 'SUCCESS' ||
            order?.paymentStatus === 'SUCCESS' ||
            ['CONFIRMED', 'PROCESSING', 'PARTIALLY_SHIPPED', 'SHIPPED', 'DELIVERED'].includes(order?.status || '')
          return isPaid ? 'Paid' : 'Unpaid'
        }
        if (params.value && typeof params.value === 'object') {
          return JSON.stringify(params.value)
        }
        return params.value ?? ''
      },
    })
  }, [])

  // Cell Renderers with strict Y-axis vertical centering
  const OrderNumberCellRenderer = useCallback((props: CustomCellRendererProps<AdminOrder>) => {
    const o = props.data
    if (!o) return null
    const text = o.orderNumber || `#${o.id.slice(-6).toUpperCase()}`
    return (
      <div className="flex items-center w-full h-full font-mono font-bold text-sm text-gray-800">
        {text}
      </div>
    )
  }, [])

  const CustomerProductCellRenderer = useCallback((props: CustomCellRendererProps<AdminOrder>) => {
    const order = props.data
    if (!order) return null
    const firstItem = order.items?.[0]?.productName ?? 'Standard Package'
    const moreItems = order.items?.length > 1 ? ` +${order.items.length - 1} more` : ''

    return (
      <div className="flex items-center gap-2.5 w-full h-full py-1">
        <div className="w-8 h-8 rounded-lg bg-gray-100 border border-gray-200 shrink-0 flex items-center justify-center text-[0.6875rem] text-gray-500 font-bold">
          PKG
        </div>
        <div className="min-w-0 flex-1 flex flex-col justify-center leading-tight">
          <p className="text-gray-900 font-semibold text-sm truncate" title={firstItem + moreItems}>
            {firstItem}
            {moreItems && <span className="text-xs text-gray-400 font-normal">{moreItems}</span>}
          </p>
          {order.customerName && (
            <p className="text-xs text-gray-500 truncate mt-0.5" title={order.customerName}>
              {order.customerName}
            </p>
          )}
        </div>
      </div>
    )
  }, [])

  const AddressCellRenderer = useCallback((props: CustomCellRendererProps<AdminOrder>) => {
    const order = props.data
    if (!order) return null
    const addr = formatDeliveryAddress(order.shippingAddress)
    return (
      <div className="flex items-center w-full h-full text-sm text-gray-600 truncate" title={addr}>
        {addr}
      </div>
    )
  }, [])

  const DateCellRenderer = useCallback((props: CustomCellRendererProps<AdminOrder>) => {
    const o = props.data
    if (!o) return null
    const d = new Date(o.createdAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
    return (
      <div className="flex items-center w-full h-full text-gray-600 text-sm font-mono">
        {d}
      </div>
    )
  }, [])

  const PriceCellRenderer = useCallback((props: CustomCellRendererProps<AdminOrder>) => {
    const o = props.data
    if (!o) return null
    const num = Number(o.total || o.totalAmount || 0)
    return (
      <div className="flex items-center w-full h-full text-[#263431] font-bold text-sm font-mono">
        ₹{num.toLocaleString('en-IN')}
      </div>
    )
  }, [])

  const PaymentCellRenderer = useCallback((props: CustomCellRendererProps<AdminOrder>) => {
    const order = props.data
    if (!order) return null
    const isPaid =
      order.payment?.status === 'SUCCESS' ||
      order.paymentStatus === 'SUCCESS' ||
      ['CONFIRMED', 'PROCESSING', 'PARTIALLY_SHIPPED', 'SHIPPED', 'DELIVERED'].includes(order.status)

    return (
      <div className="flex items-center w-full h-full">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${isPaid
            ? 'bg-[#23865A]/12 text-[#23865A] border-[#23865A]/30'
            : 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30'
          }`}>
          <span
            className={`h-1.5 w-1.5 rounded-full ${isPaid ? 'bg-[#23865A]' : 'bg-[#D94B45]'}`}
          />
          {isPaid ? 'Paid' : 'Unpaid'}
        </span>
      </div>
    )
  }, [])

  const StatusActionCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminOrder>) => {
      const order = props.data
      if (!order) return null
      const isUpdating = updatingOrderId === order.id

      if (isUpdating) {
        return (
          <div className="flex items-center w-full h-full">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-[#EAF2EF] text-[#263431] border border-[#A3B197] animate-pulse">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2A2720]" />
              Updating...
            </span>
          </div>
        )
      }

      return (
        <div className="flex items-center w-full h-full">
          <div className="relative inline-block group">
            <select
              value={order.status}
              onChange={(e) => {
                const nextStatus = e.target.value
                if (nextStatus !== order.status) {
                  updateStatusMutation.mutate({
                    orderId: order.id,
                    status: nextStatus,
                  })
                }
              }}
              disabled={updatingOrderId !== null}
              className={`appearance-none cursor-pointer text-xs font-bold px-3 py-1.5 pr-7 rounded-full border shadow-xs transition-all outline-none focus:ring-2 focus:ring-[#D5E24A] disabled:opacity-50 ${STATUS_BADGE_STYLE[order.status] ??
                'bg-[#EAF2EF] text-[#263431] border-[#A3B197]'
                }`}
              title="Click to update order status"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option
                  key={opt.value}
                  value={opt.value}
                  className="bg-white text-gray-800 py-1 font-medium"
                >
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-current opacity-70 group-hover:opacity-100 transition-opacity" />
          </div>
        </div>
      )
    },
    [updatingOrderId, updateStatusMutation]
  )

  const InvoiceCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminOrder>) => {
      const order = props.data
      if (!order) return null
      const isDownloading = downloadingInvoiceId === order.id
      return (
        <div className="flex items-center justify-center w-full h-full">
          <button
            type="button"
            onClick={() => handleDownloadInvoice(order)}
            disabled={isDownloading}
            title="Download GST Invoice PDF"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#A3B197] bg-white text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50 transition-colors"
          >
            {isDownloading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <FileText className="w-3.5 h-3.5" />
            )}
            <span>PDF</span>
          </button>
        </div>
      )
    },
    [downloadingInvoiceId, handleDownloadInvoice],
  )

  const colDefs = useMemo<ColDef<AdminOrder>[]>(() => {
    return [
      {
        headerName: 'No',
        width: 60,
        valueGetter: (params) => (params.node?.rowIndex != null ? params.node.rowIndex + 1 : ''),
        cellClass: 'flex items-center text-gray-500 text-xs font-mono',
        sortable: false,
        filter: false,
      },
      {
        headerName: 'Order Number',
        field: 'orderNumber',
        flex: 1.1,
        minWidth: 125,
        cellRenderer: OrderNumberCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Customer / Product',
        field: 'customerName',
        flex: 1.8,
        minWidth: 180,
        cellRenderer: CustomerProductCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Delivery Address',
        field: 'shippingAddress',
        colId: 'shippingAddress',
        flex: 1.6,
        minWidth: 160,
        valueGetter: (params) => formatDeliveryAddress(params.data?.shippingAddress),
        cellRenderer: AddressCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Date',
        field: 'createdAt',
        flex: 1,
        minWidth: 105,
        cellRenderer: DateCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agDateColumnFilter',
      },
      {
        headerName: 'Price',
        field: 'total',
        flex: 1,
        minWidth: 105,
        cellRenderer: PriceCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agNumberColumnFilter',
      },
      {
        headerName: 'Payment',
        field: 'paymentStatus',
        flex: 1,
        minWidth: 105,
        cellRenderer: PaymentCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Status (Update)',
        field: 'status',
        width: 175,
        pinned: 'right',
        cellRenderer: StatusActionCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Invoice',
        width: 90,
        pinned: 'right',
        sortable: false,
        filter: false,
        resizable: false,
        cellRenderer: InvoiceCellRenderer,
        cellClass: 'flex items-center justify-center',
      },
    ]
  }, [
    OrderNumberCellRenderer,
    CustomerProductCellRenderer,
    AddressCellRenderer,
    DateCellRenderer,
    PriceCellRenderer,
    PaymentCellRenderer,
    StatusActionCellRenderer,
    InvoiceCellRenderer,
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
      <Header title="Order Management" onMenuClick={() => setDrawerOpen(true)} />

      {/* Floating Status Notification Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl text-sm font-medium border animate-in slide-in-from-bottom duration-200 ${toast.type === 'success'
              ? 'bg-[#101817] text-white border-[#D5E24A]/60 shadow-[#101817]/20'
              : 'bg-[#D94B45] text-white border-[#D94B45] shadow-[#D94B45]/20'
            }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#D5E24A] shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-white shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="p-4 sm:p-6 space-y-6">
        {/* Page Top Header & Tab Navigation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className={`${microgrammaBold.className} text-[1.375rem] font-bold text-[#2A2720] tracking-tight`}>
              Orders Management
            </h2>
            <p className="text-xs text-[#78857F] font-medium mt-0.5">
              Analyze monthly order volumes, fulfillment velocity, and manage live customer orders
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#A3B197] bg-white text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-60 transition-colors"
              title="Refresh orders directly from database"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            {/* Two-Tab Switcher */}
            <div className="flex items-center bg-[#EAF2EF] border border-[#A3B197]/60 p-1.5 rounded-2xl text-xs font-semibold gap-1">
            <button
              onClick={() => setMainTab('overview')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                mainTab === 'overview'
                  ? 'bg-[#101817] text-[#D5E24A] shadow-xs font-bold'
                  : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Orders Overview</span>
            </button>

            <button
              onClick={() => setMainTab('table')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all ${
                mainTab === 'table'
                  ? 'bg-[#101817] text-[#D5E24A] shadow-xs font-bold'
                  : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
              }`}
            >
              <TableIcon className="h-4 w-4" />
              <span>Orders Table</span>
              <span
                className={`text-[0.625rem] px-2 py-0.5 rounded-full font-bold font-mono ${
                  mainTab === 'table'
                    ? 'bg-[#D5E24A] text-[#2A2720]'
                    : 'bg-white text-[#2A2720] border border-[#A3B197]/50'
                }`}
              >
                {isLoading ? '—' : (data?.total ?? data?.orders?.length ?? 0)}
              </span>
            </button>
          </div>
          </div>
        </div>

        {/* TAB 1: Orders Overview */}
        {mainTab === 'overview' && (
          <div className="animate-in fade-in duration-200">
            <OrderOverview
              orders={data?.orders ?? []}
              isLoading={isLoading}
              onSwitchToTable={handleSwitchToTable}
            />
          </div>
        )}

        {/* TAB 2: Orders Table */}
        {mainTab === 'table' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* KPI cards — fluid stretching with CSS Grid auto-fit */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
              <KpiCard
                title="Total Orders"
                value={dash?.totalOrders ?? '—'}
                icon={ShoppingBag}
                isLoading={isLoading}
                subtitle="All active orders"
              />
              <KpiCard
                title="New Orders"
                value={counts?.newOrders ?? '—'}
                icon={Clock}
                variant="amber"
                isLoading={isLoading}
                subtitle="Requires processing"
              />
              <KpiCard
                title="Completed Orders"
                value={counts?.completed ?? '—'}
                icon={CheckCircle2}
                variant="emerald"
                isLoading={isLoading}
                subtitle="Fulfilled & delivered"
              />
              <KpiCard
                title="Canceled Orders"
                value={counts?.canceled ?? '—'}
                icon={AlertCircle}
                variant="rose"
                isLoading={isLoading}
                subtitle="Canceled or returned"
              />
            </div>

            {/* Filter tabs + search row */}
            <div className="bg-white border border-[#A3B197]/60 rounded-2xl p-5 shadow-xs space-y-4">
              {/* Scoped CSS enforcing vertical Y-axis centering */}
              <style>{`
                .ag-grid-orders .ag-cell {
                  display: flex !important;
                  align-items: center !important;
                }
                .ag-grid-orders .ag-cell-wrapper {
                  display: flex !important;
                  align-items: center !important;
                  height: 100% !important;
                  width: 100% !important;
                }
                .ag-grid-orders .ag-cell-value {
                  display: flex !important;
                  align-items: center !important;
                  height: 100% !important;
                  width: 100% !important;
                }
                .ag-grid-orders .ag-react-container {
                  display: flex !important;
                  align-items: center !important;
                  height: 100% !important;
                  width: 100% !important;
                }
                .ag-grid-orders .ag-header-cell-label {
                  display: flex !important;
                  align-items: center !important;
                  height: 100% !important;
                }
              `}</style>

              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex bg-[#EAF2EF] border border-[#A3B197]/50 rounded-lg p-1 text-xs sm:text-sm overflow-x-auto max-w-full gap-0.5">
                  {TABS.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => {
                        setActiveTab(tab.key)
                      }}
                      className={`px-3 py-1.5 rounded-md font-medium transition-colors whitespace-nowrap ${
                        activeTab === tab.key ? 'bg-[#101817] text-[#D5E24A] shadow-sm font-semibold' : 'text-[#263431]/75 hover:text-[#2A2720]'
                      }`}
                    >
                      {tab.label} ({tabCounts[tab.key] ?? 0})
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#78857F]" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search order ID, item, buyer..."
                      className="pl-8 pr-2 py-1.5 rounded-lg bg-[#EAF2EF]/60 border border-[#A3B197] text-xs text-[#263431] placeholder:text-[#78857F] outline-none w-48 sm:w-60 focus:bg-white focus:border-[#2A2720] transition-all"
                    />
                  </div>

                  <button
                    onClick={() => setShowFloatingFilters((prev) => !prev)}
                    className={`p-2 rounded-lg border border-[#A3B197] text-[#2A2720] hover:bg-[#EAF2EF] transition-colors ${
                      showFloatingFilters ? 'bg-[#D5E24A]/40 border-[#2A2720]' : 'bg-white'
                    }`}
                    title="Toggle column filters"
                    type="button"
                  >
                    <Filter className="h-4 w-4" />
                  </button>

                  <button
                    onClick={handleExportCsv}
                    disabled={!filteredOrders.length}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A3B197] text-xs font-medium text-[#263431] hover:bg-[#EAF2EF] disabled:opacity-50 transition-colors"
                    title="Export orders to CSV"
                    type="button"
                  >
                    <Download className="h-3.5 w-3.5" />
                    CSV
                  </button>
                </div>
              </div>

              {/* AG Grid */}
              <div
                className="ag-grid-orders w-full min-w-0 rounded-xl overflow-hidden border border-[#A3B197]/60"
                style={{ height: '540px' }}
              >
                <style jsx global>{`
                  .ag-grid-orders .ag-cell,
                  .ag-grid-orders .ag-cell-wrapper,
                  .ag-grid-orders .ag-cell-value,
                  .ag-grid-orders .ag-react-container,
                  .ag-grid-orders .ag-header-cell-label {
                    display: flex !important;
                    align-items: center !important;
                    height: 100% !important;
                  }
                `}</style>
                <AgGridReact<AdminOrder>
                  ref={gridRef}
                  theme={obparkGridTheme}
                  rowData={filteredOrders}
                  columnDefs={colDefs}
                  defaultColDef={defaultColDef}
                  autoSizeStrategy={{ type: 'fitGridWidth', defaultMinWidth: 75 }}
                  onGridReady={(params) => params.api.sizeColumnsToFit()}
                  quickFilterText={searchQuery}
                  pagination={true}
                  paginationPageSize={10}
                  paginationPageSizeSelector={[10, 20, 50, 100]}
                  rowHeight={52}
                  headerHeight={36}
                  loading={isLoading}
                  animateRows={true}
                  enableCellTextSelection={true}
                  overlayNoRowsTemplate="<div class='p-8 text-center text-[#78857F] text-sm'>No orders found</div>"
                  overlayLoadingTemplate="<div class='p-8 text-center text-[#2A2720] text-sm font-medium'>Loading orders...</div>"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
