'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { microgrammaBold } from '@/lib/fonts'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import { dialog } from '@/lib/dialog'
import { toast } from '@/lib/toast'
import {
  Truck,
  Search,
  Package,
  ExternalLink,
  CheckCircle,
  Clock,
  Send,
  Edit2,
  Copy,
  Check,
  Building,
  Calendar,
} from 'lucide-react'
import { useVendors } from '@/hooks/useVendors'

interface ShipmentItem {
  id: string
  orderId: string
  orderNumber: string
  vendorId: string
  vendorName: string
  vendorEmail: string
  status: 'PENDING' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED'
  courierName?: string
  trackingNumber?: string
  courierWebsite?: string
  items: Array<{
    name: string
    quantity: number
    price: number
    image?: string
  }>
  grossSales: number
  commissionRate: number
  platformFee: number
  netPayable: number
  payoutStatus: 'PENDING' | 'ELIGIBLE' | 'SETTLED'
  settlementRef?: string
  settlementDate?: string
  dispatchedAt?: string
  deliveredAt?: string
  createdAt: string
  dispatchUrl: string
}

interface ShipmentsResponse {
  shipments: ShipmentItem[]
  total: number
  page: number
  limit: number
}

const POPULAR_COURIERS = [
  'Blue Dart',
  'Delhivery',
  'DTDC',
  'Ekart Logistics',
  'Shadowfax',
  'Xpressbees',
  'India Post (Speed Post)',
  'Professional Couriers',
  'Ecom Express',
  'Shiprocket',
  'Other',
]

export default function ShipmentsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [vendorFilter, setVendorFilter] = useState<string>('ALL')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Modal State for AWB Override
  const [activeShipment, setActiveShipment] = useState<ShipmentItem | null>(null)
  const [overrideCourier, setOverrideCourier] = useState('Blue Dart')
  const [overrideCustomCourier, setOverrideCustomCourier] = useState('')
  const [overrideTracking, setOverrideTracking] = useState('')
  const [overrideWebsite, setOverrideWebsite] = useState('')

  // Query Vendors for dropdown
  const { data: vendors = [] } = useVendors()

  // Query Shipments
  const { data, isLoading } = useQuery<ShipmentsResponse>({
    queryKey: ['admin', 'shipments', statusFilter, vendorFilter],
    queryFn: () => {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      if (vendorFilter !== 'ALL') params.set('vendorId', vendorFilter)
      params.set('limit', '50')
      return api.get<ShipmentsResponse>(`/admin/shipments?${params.toString()}`)
    },
    refetchInterval: 30000,
  })

  const shipments = data?.shipments || []

  // Filter in memory for search
  const filteredShipments = shipments.filter((s) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      s.orderNumber.toLowerCase().includes(q) ||
      s.vendorName.toLowerCase().includes(q) ||
      (s.trackingNumber && s.trackingNumber.toLowerCase().includes(q)) ||
      (s.courierName && s.courierName.toLowerCase().includes(q))
    )
  })

  // Mutations
  const overrideMutation = useMutation({
    mutationFn: ({
      id,
      courierName,
      trackingNumber,
      courierWebsite,
    }: {
      id: string
      courierName: string
      trackingNumber: string
      courierWebsite?: string
    }) =>
      api.patch(`/admin/shipments/${id}/override`, {
        courierName,
        trackingNumber,
        courierWebsite,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'shipments'] })
      toast.success('Courier tracking updated')
      setActiveShipment(null)
      setOverrideTracking('')
      setOverrideWebsite('')
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to update courier tracking')
    },
  })

  const deliverMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/shipments/${id}/deliver`, {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'shipments'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
      toast.success('Shipment marked as delivered')
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to mark shipment as delivered')
    },
  })

  const resendEmailMutation = useMutation({
    mutationFn: (id: string) => api.post(`/admin/shipments/${id}/resend-email`, {}),
    onSuccess: (res: any) => {
      toast.success(res?.message || 'Dispatch packing slip resent successfully!')
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to resend dispatch email')
    },
  })

  const handleOpenOverride = (shipment: ShipmentItem) => {
    setActiveShipment(shipment)
    if (shipment.courierName && POPULAR_COURIERS.includes(shipment.courierName)) {
      setOverrideCourier(shipment.courierName)
      setOverrideCustomCourier('')
    } else if (shipment.courierName) {
      setOverrideCourier('Other')
      setOverrideCustomCourier(shipment.courierName)
    } else {
      setOverrideCourier('Blue Dart')
      setOverrideCustomCourier('')
    }
    setOverrideTracking(shipment.trackingNumber || '')
    setOverrideWebsite(shipment.courierWebsite || '')
  }

  const handleSaveOverride = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeShipment) return
    const finalCourier =
      overrideCourier === 'Other' ? overrideCustomCourier.trim() : overrideCourier

    if (!finalCourier) {
      toast.warning('Please specify the courier partner name.')
      return
    }
    if (!overrideTracking.trim()) {
      toast.warning('Please enter a valid tracking number / AWB.')
      return
    }

    overrideMutation.mutate({
      id: activeShipment.id,
      courierName: finalCourier,
      trackingNumber: overrideTracking.trim(),
      courierWebsite: overrideWebsite.trim() || undefined,
    })
  }

  const copyMagicLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2500)
  }

  // Count KPIs
  const totalCount = shipments.length
  const pendingCount = shipments.filter((s) => s.status === 'PENDING').length
  const dispatchedCount = shipments.filter((s) => s.status === 'DISPATCHED').length
  const deliveredCount = shipments.filter((s) => s.status === 'DELIVERED').length

  return (
    <div className="min-h-screen">
      <Header title="Shipments" />

      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/62 backdrop-blur-xl backdrop-saturate-150 p-6 rounded-2xl border border-[#A3B197]/60 shadow-xs">
          <div>
            <h1 className={`${microgrammaBold.className} text-2xl font-bold text-[#2A2720] tracking-tight flex items-center gap-2`}>
              <Truck className="w-7 h-7 text-[#2A2720]" />
              Vendor Shipments & Dispatch
            </h1>
            <p className="text-xs text-[#52615B] mt-1">
              Track multi-vendor order fulfillment, monitor magic-link dispatch confirmations, and manage courier tracking.
            </p>
          </div>
        </div>

        {/* KPI Cards — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <KpiCard
            title="Total Shipments"
            value={totalCount}
            icon={Truck}
            isLoading={isLoading}
            subtitle="All fulfillment orders"
          />

          <KpiCard
            title="Awaiting Dispatch"
            value={pendingCount}
            icon={Clock}
            variant="amber"
            isLoading={isLoading}
            subtitle="Vendor action needed"
          />

          <KpiCard
            title="In Transit"
            value={dispatchedCount}
            icon={Package}
            isLoading={isLoading}
            subtitle="Dispatched with couriers"
          />

          <KpiCard
            title="Delivered"
            value={deliveredCount}
            icon={CheckCircle}
            variant="emerald"
            isLoading={isLoading}
            subtitle="Customer received"
          />
        </div>

      {/* Filter and Search Bar */}
      <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 p-4 rounded-2xl border border-[#A3B197]/60 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#52615B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by order #, vendor, or AWB..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm text-[#263431] placeholder:text-[#52615B] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Vendor Filter */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#52615B] font-medium">Vendor:</span>
            <select
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              className="border border-[#A3B197] rounded-lg px-2.5 py-1.5 text-xs text-[#263431] focus:outline-none focus:ring-1 focus:ring-[#2A2720] bg-white"
            >
              <option value="ALL">All Vendors</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.businessName || v.contactPerson}
                </option>
              ))}
            </select>
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 bg-[#EAF2EF] border border-[#A3B197]/60 p-1 rounded-lg">
            {['ALL', 'PENDING', 'DISPATCHED', 'DELIVERED'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                  statusFilter === st
                    ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                    : 'text-[#263431]/80 hover:text-[#2A2720]'
                }`}
              >
                {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Shipments Table */}
      <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 rounded-2xl border border-white/85 ring-1 ring-[#101817]/[0.06] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-[#52615B]">Loading shipments...</div>
        ) : filteredShipments.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-12 h-12 text-[#839D92] mx-auto mb-3" />
            <h3 className={`${microgrammaBold.className} text-base font-semibold text-[#2A2720]`}>No shipments found</h3>
            <p className="text-sm text-[#52615B] mt-1">
              Shipments are automatically generated when customer orders contain vendor-assigned products.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EAF2EF] border-b border-[#A3B197]/60 text-[#2A2720] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Order & Date</th>
                  <th className="py-3 px-4">Vendor Partner</th>
                  <th className="py-3 px-4">Items in Package</th>
                  <th className="py-3 px-4">Subtotal</th>
                  <th className="py-3 px-4">Fulfillment Status</th>
                  <th className="py-3 px-4">Logistics / Tracking</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A3B197]/30">
                {filteredShipments.map((s) => {
                  return (
                    <tr key={s.id} className="hover:bg-[#EAF2EF]/40 transition-colors">
                      {/* Order & Date */}
                      <td className="py-3.5 px-4 font-medium text-[#263431]">
                        <span className="font-mono text-[#2A2720] font-bold block">
                          #{s.orderNumber}
                        </span>
                        <span className="text-[0.6875rem] text-[#52615B] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {new Date(s.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </td>

                      {/* Vendor Partner */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#263431] flex items-center gap-1.5">
                          <Building className="w-3.5 h-3.5 text-[#52615B]" />
                          {s.vendorName}
                        </div>
                        <span className="text-[0.6875rem] text-[#52615B] block truncate max-w-[150px]">
                          {s.vendorEmail}
                        </span>
                      </td>

                      {/* Items */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1 max-w-xs">
                          {Array.isArray(s.items) &&
                            s.items.map((item, idx) => (
                              <div key={idx} className="text-[#263431] truncate">
                                <span className="font-semibold text-[#2A2720]">{item.quantity}x</span>{' '}
                                {item.name}
                              </div>
                            ))}
                        </div>
                      </td>

                      {/* Subtotal */}
                      <td className="py-3.5 px-4 font-semibold text-[#263431] font-mono">
                        ₹{Number(s.grossSales ?? 0).toFixed(2)}
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-4">
                        {s.status === 'PENDING' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold bg-[#E99A35]/15 text-[#8F5306] border border-[#E99A35]/30">
                            <Clock className="w-3 h-3" /> Awaiting Dispatch
                          </span>
                        )}
                        {s.status === 'DISPATCHED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197]">
                            <Truck className="w-3 h-3" /> In Transit
                          </span>
                        )}
                        {s.status === 'DELIVERED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold bg-[#23865A]/12 text-[#23865A] border border-[#23865A]/30">
                            <CheckCircle className="w-3 h-3" /> Delivered
                          </span>
                        )}
                        {s.status === 'CANCELLED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.6875rem] font-semibold bg-[#D94B45]/12 text-[#D94B45] border border-[#D94B45]/30">
                            Cancelled
                          </span>
                        )}
                      </td>

                      {/* Logistics / Tracking */}
                      <td className="py-3.5 px-4">
                        {s.trackingNumber ? (
                          <div className="space-y-0.5">
                            <span className="font-semibold text-[#263431] block">
                              {s.courierName || 'Courier Partner'}
                            </span>
                            <span className="font-mono text-[#23865A] font-medium block">
                              AWB: {s.trackingNumber}
                            </span>
                            {s.courierWebsite && (
                              <a
                                href={s.courierWebsite}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[0.6875rem] text-[#2A2720] hover:underline font-semibold flex items-center gap-1"
                              >
                                Track on Website <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#52615B] italic">No AWB entered yet</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* Copy Magic Link */}
                          <button
                            onClick={() => copyMagicLink(s.dispatchUrl, s.id)}
                            title="Copy vendor zero-login dispatch magic link"
                            className="p-1.5 rounded-lg border border-[#A3B197] text-[#2A2720] hover:bg-[#EAF2EF] transition-colors"
                          >
                            {copiedId === s.id ? (
                              <Check className="w-3.5 h-3.5 text-[#23865A]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {/* Resend Packing Slip Email */}
                          <button
                            onClick={() => resendEmailMutation.mutate(s.id)}
                            disabled={resendEmailMutation.isPending}
                            title="Resend packing slip email to vendor"
                            className="p-1.5 rounded-lg border border-[#A3B197] text-[#2A2720] hover:bg-[#EAF2EF] transition-colors"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>

                          {/* Enter or Edit AWB */}
                          <button
                            onClick={() => handleOpenOverride(s)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#EAF2EF] hover:bg-[#D0DDD4]/50 border border-[#A3B197]/50 text-[#2A2720] font-medium flex items-center gap-1 transition-colors"
                          >
                            <Edit2 className="w-3 h-3" />
                            {s.trackingNumber ? 'Edit AWB' : 'Enter AWB'}
                          </button>

                          {/* Mark Delivered */}
                          {s.status === 'DISPATCHED' && (
                            <button
                              onClick={async () => {
                                const ok = await dialog.confirm({
                                  title: 'Confirm Delivery',
                                  message: `Confirm delivery for Order #${s.orderNumber}? This will mark the payout as eligible.`,
                                  confirmText: 'Mark Delivered',
                                  cancelText: 'Cancel',
                                  variant: 'info',
                                })
                                if (ok) {
                                  deliverMutation.mutate(s.id)
                                }
                              }}
                              disabled={deliverMutation.isPending}
                              className="px-2.5 py-1.5 rounded-lg bg-[#23865A] hover:bg-[#1C6D49] text-white font-medium flex items-center gap-1 transition-colors shadow-xs"
                            >
                              <CheckCircle className="w-3 h-3" />
                              Delivered
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual AWB Override Modal */}
      {activeShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 backdrop-blur-xs p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#101817]/[0.08] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div>
              <h3 className={`${microgrammaBold.className} text-lg font-bold text-[#2A2720] flex items-center gap-2`}>
                <Truck className="w-5 h-5 text-[#2A2720]" />
                Update Courier Dispatch Info
              </h3>
              <p className="text-xs text-[#52615B] mt-1">
                Order <span className="font-bold text-[#263431]">#{activeShipment.orderNumber}</span> • Vendor:{' '}
                <span className="font-semibold text-[#263431]">{activeShipment.vendorName}</span>
              </p>
            </div>

            <form onSubmit={handleSaveOverride} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">
                  Courier / Logistics Partner *
                </label>
                <select
                  value={overrideCourier}
                  onChange={(e) => setOverrideCourier(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720] bg-white"
                >
                  {POPULAR_COURIERS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {overrideCourier === 'Other' && (
                <div>
                  <label className="text-xs font-semibold text-[#263431] block mb-1">
                    Custom Courier Partner Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={overrideCustomCourier}
                    onChange={(e) => setOverrideCustomCourier(e.target.value)}
                    placeholder="e.g. Maruti Air Courier"
                    className="w-full px-3 py-2 text-sm text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">
                  Tracking Number / Airway Bill (AWB) *
                </label>
                <input
                  type="text"
                  required
                  value={overrideTracking}
                  onChange={(e) => setOverrideTracking(e.target.value.toUpperCase())}
                  placeholder="e.g. DEL-772918239"
                  className="w-full px-3 py-2 text-sm font-mono text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">
                  Tracking Website URL (Optional)
                </label>
                <input
                  type="url"
                  value={overrideWebsite}
                  onChange={(e) => setOverrideWebsite(e.target.value)}
                  placeholder="https://delhivery.com/track/package/..."
                  className="w-full px-3 py-2 text-sm text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={() => setActiveShipment(null)}
                  className="px-4 py-2 text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={overrideMutation.isPending}
                  className="px-4 py-2 text-xs font-bold bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] rounded-lg transition-colors shadow-xs"
                >
                  {overrideMutation.isPending ? 'Saving...' : 'Save & Confirm Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
