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
  Package,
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
import { Tabs } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SearchInput } from '@/components/ui/Input'
import { toast } from '@/lib/toast'

// Register all Community features
ModuleRegistry.registerModules([AllCommunityModule])

const obparkGridTheme = createObparkGridTheme({
  headerFontSize: 12,
  fontSize: 13,
  rowHeight: 54,
  headerHeight: 42,
  cellHorizontalPadding: 10,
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
  payment?: { status: string; gateway?: string; amount?: number } | null
  paymentStatus?: string
}

function getPaymentBadgeInfo(order?: AdminOrder | null) {
  const rawStatus = (order?.payment?.status || order?.paymentStatus || 'PENDING').toUpperCase()
  const gateway = (order?.payment?.gateway || '').toUpperCase()
  const isPaid = rawStatus === 'SUCCESS' || rawStatus === 'PAID' || rawStatus === 'COMPLETED'

  if (gateway === 'COD') {
    if (isPaid) {
      return {
        label: 'COD · Paid',
        cls: 'bg-[#23865A]/12 text-[#1B6A47] border-[#23865A]/30',
        dot: 'bg-[#23865A]',
      }
    }
    if (rawStatus === 'FAILED') {
      return {
        label: 'COD · Failed',
        cls: 'bg-[#D94B45]/12 text-[#B02E29] border-[#D94B45]/30',
        dot: 'bg-[#D94B45]',
      }
    }
    if (rawStatus === 'REFUNDED') {
      return {
        label: 'COD · Refunded',
        cls: 'bg-[#EAF2EF] text-[#52615B] border-[#A3B197]/60',
        dot: 'bg-[#52615B]',
      }
    }
    if (rawStatus === 'CANCELLED') {
      return {
        label: 'COD · Cancelled',
        cls: 'bg-[#EAF2EF] text-[#52615B] border-[#A3B197]/60',
        dot: 'bg-[#52615B]',
      }
    }
    return {
      label: 'COD',
      cls: 'bg-[#3B6D8C]/12 text-[#27506A] border-[#3B6D8C]/35',
      dot: 'bg-[#3B6D8C]',
    }
  }

  return isPaid
    ? {
        label: 'Paid',
        cls: 'bg-[#23865A]/12 text-[#1B6A47] border-[#23865A]/30',
        dot: 'bg-[#23865A]',
      }
    : rawStatus === 'FAILED'
      ? {
          label: 'Failed',
          cls: 'bg-[#D94B45]/12 text-[#B02E29] border-[#D94B45]/30',
          dot: 'bg-[#D94B45]',
        }
      : rawStatus === 'REFUNDED'
        ? {
            label: 'Refunded',
            cls: 'bg-[#EAF2EF] text-[#52615B] border-[#A3B197]/60',
            dot: 'bg-[#52615B]',
          }
        : rawStatus === 'CANCELLED'
          ? {
              label: 'Cancelled',
              cls: 'bg-[#EAF2EF] text-[#52615B] border-[#A3B197]/60',
              dot: 'bg-[#52615B]',
            }
          : {
              label: 'Unpaid',
              cls: 'bg-[#E99A35]/14 text-[#8F5306] border-[#E99A35]/35',
              dot: 'bg-[#8F5306]',
            }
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
  PARTIALLY_SHIPPED: 'bg-[#3B6D8C]/12 text-[#27506A] border-[#3B6D8C]/35 hover:bg-[#3B6D8C]/20',
  SHIPPED: 'bg-[#D5E24A]/35 text-[#2A2720] border-[#A3B197] hover:bg-[#D5E24A]/50',
  DELIVERED: 'bg-[#23865A]/15 text-[#23865A] border-[#23865A]/40 hover:bg-[#23865A]/25',
  PENDING: 'bg-[#E99A35]/12 text-[#8F5306] border-[#E99A35]/30 hover:bg-[#E99A35]/20',
  CANCELLED: 'bg-[#D94B45]/12 text-[#D94B45] border-[#D94B45]/30 hover:bg-[#D94B45]/20',
  REFUNDED: 'bg-[#EAF2EF] text-[#52615B] border-[#A3B197]/60 hover:bg-[#D0DDD4]/40',
}

export default function OrdersPage() {
  const queryClient = useQueryClient()
  const [mainTab, setMainTab] = useState<'overview' | 'table'>('overview')
  const [activeTab, setActiveTab] = useState('ALL')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [showFloatingFilters, setShowFloatingFilters] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [confirmingCodOrderId, setConfirmingCodOrderId] = useState<string | null>(null)
  const [downloadingInvoiceId, setDownloadingInvoiceId] = useState<string | null>(null)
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
      toast.error(err?.message || 'Failed to download invoice PDF')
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
      toast.success(
        `Order #${variables.orderId.slice(-6).toUpperCase()} status updated to ${variables.status}`
      )
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to update order status')
    },
    onSettled: () => {
      setUpdatingOrderId(null)
    },
  })

  const confirmCodMutation = useMutation({
    mutationFn: async (orderId: string) => {
      setConfirmingCodOrderId(orderId)
      return api.patch<{ message?: string }>(`/admin/orders/${orderId}/payment/confirm-cod`, {})
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders', 'counts'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'transactions'] })
      toast.success(res?.message || 'COD payment marked as paid')
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to confirm COD payment')
    },
    onSettled: () => {
      setConfirmingCodOrderId(null)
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
      const paymentMatch = getPaymentBadgeInfo(o).label.toLowerCase().includes(q)
      return idMatch || orderNumMatch || productMatch || customerMatch || addressMatch || paymentMatch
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
          return getPaymentBadgeInfo(order).label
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
        <div className="w-8 h-8 rounded-lg bg-[#EAF2EF]/80 border border-[#A3B197]/50 shrink-0 flex items-center justify-center text-[#52615B]">
          <Package className="w-4 h-4" />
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

  const PaymentCellRenderer = useCallback(
    (props: CustomCellRendererProps<AdminOrder>) => {
      const order = props.data
      if (!order) return null
      const badge = getPaymentBadgeInfo(order)
      const isPendingCod =
        (order.payment?.gateway || '').toUpperCase() === 'COD' &&
        (order.payment?.status || order.paymentStatus || 'PENDING').toUpperCase() === 'PENDING' &&
        order.status !== 'CANCELLED' &&
        order.status !== 'REFUNDED'
      const isConfirming = confirmingCodOrderId === order.id

      return (
        <div className="flex items-center gap-1.5 w-full h-full">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${badge.cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
            {badge.label}
          </span>
          {isPendingCod && (
            <button
              type="button"
              disabled={confirmingCodOrderId !== null}
              onClick={() => {
                const label = order.orderNumber || `#${order.id.slice(-6).toUpperCase()}`
                if (window.confirm(`Confirm Cash on Delivery payment received for ${label}?`)) {
                  confirmCodMutation.mutate(order.id)
                }
              }}
              title="Mark COD payment received"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold bg-[#23865A] text-white hover:bg-[#1B6A47] disabled:opacity-50 whitespace-nowrap transition-colors"
            >
              {isConfirming ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Confirm'}
            </button>
          )}
        </div>
      )
    },
    [confirmingCodOrderId, confirmCodMutation],
  )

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
              className={`appearance-none cursor-pointer text-xs font-bold px-3 py-1.5 pr-7 rounded-full border shadow-xs transition-colors outline-none focus:ring-2 focus:ring-[#D5E24A] disabled:opacity-50 ${STATUS_BADGE_STYLE[order.status] ??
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
        width: 56,
        minWidth: 52,
        maxWidth: 64,
        valueGetter: (params) => (params.node?.rowIndex != null ? params.node.rowIndex + 1 : ''),
        cellClass: 'flex items-center text-gray-500 text-xs font-mono',
        sortable: false,
        filter: false,
      },
      {
        headerName: 'Order Number',
        field: 'orderNumber',
        flex: 1.35,
        minWidth: 195,
        cellRenderer: OrderNumberCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Customer / Product',
        field: 'customerName',
        flex: 1.75,
        minWidth: 210,
        cellRenderer: CustomerProductCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Delivery Address',
        field: 'shippingAddress',
        colId: 'shippingAddress',
        flex: 1.45,
        minWidth: 170,
        valueGetter: (params) => formatDeliveryAddress(params.data?.shippingAddress),
        cellRenderer: AddressCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Date',
        field: 'createdAt',
        flex: 0.85,
        minWidth: 112,
        cellRenderer: DateCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agDateColumnFilter',
      },
      {
        headerName: 'Price',
        field: 'total',
        flex: 0.85,
        minWidth: 110,
        cellRenderer: PriceCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agNumberColumnFilter',
      },
      {
        headerName: 'Payment',
        field: 'paymentStatus',
        colId: 'paymentStatus',
        flex: 1.25,
        minWidth: 184,
        valueGetter: (params) => getPaymentBadgeInfo(params.data).label,
        cellRenderer: PaymentCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Status (Update)',
        field: 'status',
        flex: 1.15,
        minWidth: 162,
        cellRenderer: StatusActionCellRenderer,
        cellClass: 'flex items-center',
        filter: 'agTextColumnFilter',
      },
      {
        headerName: 'Invoice',
        width: 96,
        minWidth: 92,
        maxWidth: 110,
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
      <div className="min-h-screen">
        <Header title="Order Management" onMenuClick={() => setDrawerOpen(true)} />

        <div className="p-4 sm:p-6 lg:p-7 space-y-6">
          {/* Page Top Header & Tab Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className={`${microgrammaBold.className} text-xl font-bold text-[#1E2B28] tracking-tight`}>
                Orders Management
              </h2>
              <p className="text-[13px] text-[#52615B] mt-1">
                Analyze monthly order volumes, fulfillment velocity, and manage live customer orders
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto flex-wrap">
              <Button
                variant="outline"
                size="sm"
                className="h-10"
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Refresh orders directly from database"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
              </Button>

              <Tabs
                layoutId="orders-main-tabs"
                value={mainTab}
                onChange={(v) => setMainTab(v)}
                options={[
                  { id: 'overview', label: 'Orders Overview', icon: <BarChart3 className="h-4 w-4" /> },
                  {
                    id: 'table',
                    label: 'Orders Table',
                    icon: <TableIcon className="h-4 w-4" />,
                    count: isLoading ? undefined : (data?.total ?? data?.orders?.length ?? 0),
                  },
                ]}
              />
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
                value={data?.total ?? data?.orders?.length ?? dash?.totalOrders ?? '—'}
                icon={ShoppingBag}
                isLoading={isLoading}
                subtitle="All orders in catalog"
              />
              <KpiCard
                title="New Orders"
                value={counts?.newOrders ?? '—'}
                icon={Clock}
                variant="amber"
                isLoading={isLoading}
                subtitle="Placed in last 7 days"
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
            <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-5 shadow-[0_10px_30px_-14px_rgba(16,24,23,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <Tabs
                  layoutId="orders-status-tabs"
                  value={activeTab}
                  onChange={(t) => setActiveTab(t)}
                  options={TABS.map((tab) => ({
                    id: tab.key,
                    label: tab.label,
                    count: tabCounts[tab.key] ?? 0,
                  }))}
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <SearchInput
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Search order ID, item, buyer..."
                    containerClassName="w-56 sm:w-64"
                  />

                  <Button
                    variant={showFloatingFilters ? 'accent' : 'outline'}
                    size="sm"
                    className="h-10"
                    onClick={() => setShowFloatingFilters((prev) => !prev)}
                    title="Toggle column filters"
                  >
                    <Filter className="h-4 w-4" />
                    <span className="hidden sm:inline">Filters</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="h-10"
                    onClick={handleExportCsv}
                    disabled={!filteredOrders.length}
                    title="Export orders to CSV"
                  >
                    <Download className="h-4 w-4" />
                    CSV
                  </Button>
                </div>
              </div>

              {/* AG Grid */}
              <div
                className="obpark-grid w-full min-w-0 rounded-xl overflow-hidden border border-[#A3B197]/55"
                style={{ height: '560px' }}
              >
                <AgGridReact<AdminOrder>
                  ref={gridRef}
                  theme={obparkGridTheme}
                  rowData={filteredOrders}
                  columnDefs={colDefs}
                  defaultColDef={defaultColDef}
                  quickFilterText={searchQuery}
                  pagination={true}
                  paginationPageSize={10}
                  paginationPageSizeSelector={[10, 20, 50, 100]}
                  rowHeight={54}
                  headerHeight={42}
                  loading={isLoading}
                  animateRows={true}
                  enableCellTextSelection={true}
                  overlayNoRowsTemplate="<div class='p-8 text-center text-[#52615B] text-sm'>No orders found</div>"
                  overlayLoadingTemplate="<div class='p-8 text-center text-[#1E2B28] text-sm font-medium'>Loading orders...</div>"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
