'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { getFullImageUrl } from '@/lib/utils'
import { microgrammaBold } from '@/lib/fonts'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import { toast } from '@/lib/toast'
import {
  RotateCcw,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Truck,
  DollarSign,
  AlertCircle,
  Package,
  Calendar,
  Building,
  ShieldCheck,
  Plus,
  Eye,
} from 'lucide-react'

interface WarrantyClaimItem {
  id: string
  claimNumber: string
  productId: string
  orderId: string
  serialNumber: string | null
  issueDescription: string
  status: string
  resolutionNotes: string | null
  createdAt: string
  customer?: {
    id: string
    firstName: string | null
    lastName: string | null
    email: string | null
    phoneNumber: string | null
  }
}

interface ReturnItem {
  id: string
  returnNumber: string
  orderId: string
  order: {
    id: string
    orderNumber: string
    totalAmount: number
  }
  customerId: string
  customer: {
    id: string
    firstName: string
    lastName: string
    email: string
    phoneNumber?: string
  }
  vendorId?: string
  vendor?: {
    id: string
    businessName: string
    email: string
  }
  reason: 'DEFECTIVE' | 'WRONG_ITEM' | 'NOT_AS_DESCRIBED' | 'DAMAGED_IN_TRANSIT' | 'FITMENT_ISSUE' | 'OTHER'
  description: string
  evidenceImages: string[]
  status:
    | 'REQUESTED'
    | 'APPROVED'
    | 'REJECTED'
    | 'PICKUP_SCHEDULED'
    | 'ITEM_RECEIVED'
    | 'INSPECTED_RESTOCKED'
    | 'REFUNDED'
    | 'REPLACEMENT_ISSUED'
    | 'CANCELLED'
  pickupAwb?: string
  pickupCourier?: string
  inspectionNotes?: string
  isRestocked: boolean
  refundAmount?: number
  refundRef?: string
  refundDate?: string
  refundBankDetails?: {
    accountHolderName?: string
    accountNumber?: string
    ifscCode?: string
    upiId?: string
  } | null
  createdAt: string
}

function ReturnEvidenceThumb({
  src,
  alt,
  sizeClass = 'w-16 h-16',
}: {
  src: string
  alt: string
  sizeClass?: string
}) {
  const [failed, setFailed] = useState(false)
  const url = getFullImageUrl(src)

  if (!url || failed) {
    return (
      <div
        className={`${sizeClass} rounded-lg border border-[#A3B197]/60 bg-[#EAF2EF] flex items-center justify-center text-[10px] text-[#52615B] text-center p-1 shrink-0`}
        title="Image could not be loaded"
      >
        N/A
      </div>
    )
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title="Open full image"
      className={`${sizeClass} rounded-lg border border-[#A3B197]/60 bg-white overflow-hidden shrink-0 block hover:border-[#2A2720] transition-colors`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
    </a>
  )
}

interface ReturnStats {
  requested: number
  approved: number
  received: number
  refunded: number
  rejected: number
  total: number
}

export default function ReturnsPage() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<'returns' | 'warranty'>('returns')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [activeReturn, setActiveReturn] = useState<ReturnItem | null>(null)
  const [actionType, setActionType] = useState<'status' | 'inspect' | 'refund' | null>(null)

  const [warrantySearch, setWarrantySearch] = useState('')
  const [warrantyStatusFilter, setWarrantyStatusFilter] = useState<string>('ALL')
  const [activeClaim, setActiveClaim] = useState<WarrantyClaimItem | null>(null)
  const [claimStatus, setClaimStatus] = useState<string>('APPROVED')
  const [claimResolutionNotes, setClaimResolutionNotes] = useState('')

  const [showCreateReturn, setShowCreateReturn] = useState(false)
  const [newReturnForm, setNewReturnForm] = useState({
    orderId: '',
    orderItemId: '',
    customerId: '',
    reason: 'DEFECTIVE',
    description: '',
  })

  const [showCreateClaim, setShowCreateClaim] = useState(false)
  const [newClaimForm, setNewClaimForm] = useState({
    productId: '',
    orderId: '',
    customerId: '',
    serialNumber: '',
    issueDescription: '',
  })

  const [detailReturnId, setDetailReturnId] = useState<string | null>(null)
  const { data: detailReturn, isLoading: detailLoading } = useQuery<ReturnItem>({
    queryKey: ['admin', 'returns', 'detail', detailReturnId],
    enabled: Boolean(detailReturnId),
    queryFn: () => api.get<ReturnItem>(`/admin/returns/${detailReturnId}`),
  })

  // Form states for modals
  const [newStatus, setNewStatus] = useState<string>('APPROVED')
  const [pickupCourier, setPickupCourier] = useState('Delhivery Reverse')
  const [pickupAwb, setPickupAwb] = useState('')

  const [inspectionNotes, setInspectionNotes] = useState('')
  const [isRestocked, setIsRestocked] = useState(true)

  const [refundAmount, setRefundAmount] = useState('')
  const [refundRef, setRefundRef] = useState('')
  const [isVendorResponsible, setIsVendorResponsible] = useState(false)

  // Query Stats
  const { data: stats, isLoading: statsLoading } = useQuery<ReturnStats>({
    queryKey: ['admin', 'returns', 'stats'],
    queryFn: () => api.get<ReturnStats>('/admin/returns/stats'),
  })

  // Query Returns
  const { data, isLoading } = useQuery<{ returns: ReturnItem[]; total: number }>({
    queryKey: ['admin', 'returns', statusFilter, search],
    queryFn: () => {
      const params = new URLSearchParams()
      if (statusFilter !== 'ALL') params.set('status', statusFilter)
      if (search) params.set('search', search)
      params.set('limit', '50')
      return api.get<{ returns: ReturnItem[]; total: number }>(`/admin/returns?${params.toString()}`)
    },
  })

  const returns = data?.returns || []

  // Query Warranty Claims
  const { data: warrantyData, isLoading: warrantyLoading } = useQuery<{
    claims: WarrantyClaimItem[]
    total: number
  }>({
    queryKey: ['admin', 'warranty-claims', warrantyStatusFilter, warrantySearch],
    enabled: activeTab === 'warranty',
    queryFn: () => {
      const params = new URLSearchParams()
      if (warrantyStatusFilter !== 'ALL') params.set('status', warrantyStatusFilter)
      if (warrantySearch) params.set('search', warrantySearch)
      params.set('limit', '50')
      return api.get<{ claims: WarrantyClaimItem[]; total: number }>(
        `/admin/returns/warranty/claims?${params.toString()}`,
      )
    },
  })

  const warrantyClaims = warrantyData?.claims || []

  const resolveClaimMutation = useMutation({
    mutationFn: ({
      id,
      status,
      resolutionNotes,
    }: {
      id: string
      status: string
      resolutionNotes: string
    }) =>
      api.patch(`/admin/returns/warranty/claims/${id}`, {
        status,
        resolutionNotes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'warranty-claims'] })
      setActiveClaim(null)
      setClaimResolutionNotes('')
    },
    onError: (err: any) => toast.error(err.message || 'Failed to resolve warranty claim'),
  })

  // Mutations
  const statusMutation = useMutation({
    mutationFn: ({ id, status, pickupCourier, pickupAwb, inspectionNotes }: any) =>
      api.patch(`/admin/returns/${id}/status`, {
        status,
        ...(status === 'REJECTED' || status === 'CANCELLED'
          ? {}
          : { pickupCourier, pickupAwb }),
        ...(inspectionNotes !== undefined ? { inspectionNotes } : {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'returns'] })
      closeModal()
    },
    onError: (err: any) => toast.error(err.message || 'Failed to update status'),
  })

  const inspectMutation = useMutation({
    mutationFn: ({ id, inspectionNotes, isRestocked }: any) =>
      api.patch(`/admin/returns/${id}/inspect`, { inspectionNotes, isRestocked }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'returns'] })
      closeModal()
    },
    onError: (err: any) => toast.error(err.message || 'Failed to record inspection'),
  })

  const refundMutation = useMutation({
    mutationFn: ({ id, refundAmount, refundRef, isVendorResponsible }: any) =>
      api.post(`/admin/returns/${id}/refund`, {
        refundAmount: parseFloat(refundAmount),
        refundRef,
        isVendorResponsible,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'returns'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
      closeModal()
    },
    onError: (err: any) => toast.error(err.message || 'Failed to process refund'),
  })

  const createReturnMutation = useMutation({
    mutationFn: (payload: {
      orderId: string
      orderItemId: string
      customerId: string
      reason: string
      description: string
    }) => api.post('/admin/returns', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'returns'] })
      setShowCreateReturn(false)
      setNewReturnForm({
        orderId: '',
        orderItemId: '',
        customerId: '',
        reason: 'DEFECTIVE',
        description: '',
      })
    },
    onError: (err: any) => toast.error(err.message || 'Failed to create return request'),
  })

  const createClaimMutation = useMutation({
    mutationFn: (payload: {
      productId: string
      orderId?: string
      customerId: string
      serialNumber?: string
      issueDescription: string
    }) => api.post('/admin/returns/warranty/claims', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'warranty-claims'] })
      setShowCreateClaim(false)
      setNewClaimForm({
        productId: '',
        orderId: '',
        customerId: '',
        serialNumber: '',
        issueDescription: '',
      })
    },
    onError: (err: any) => toast.error(err.message || 'Failed to create warranty claim'),
  })

  const openAction = (ret: ReturnItem, type: 'status' | 'inspect' | 'refund') => {
    setActiveReturn(ret)
    setActionType(type)
    if (type === 'status') {
      setNewStatus(ret.status === 'REQUESTED' ? 'APPROVED' : ret.status)
      setPickupCourier(ret.pickupCourier || 'Delhivery Reverse')
      setPickupAwb(ret.pickupAwb || '')
      setInspectionNotes(ret.inspectionNotes || '')
    } else if (type === 'inspect') {
      setInspectionNotes(ret.inspectionNotes || '')
      setIsRestocked(ret.isRestocked ?? true)
    } else if (type === 'refund') {
      setRefundAmount(String(ret.refundAmount || ret.order?.totalAmount || ''))
      setRefundRef(ret.refundRef || '')
      setIsVendorResponsible(ret.reason === 'DEFECTIVE' || ret.reason === 'WRONG_ITEM')
    }
  }

  const closeModal = () => {
    setActiveReturn(null)
    setActionType(null)
  }

  return (
    <div className="min-h-screen">
      <Header title="Returns & Claims" />

      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/62 backdrop-blur-xl backdrop-saturate-150 p-6 rounded-2xl border border-[#A3B197]/60 shadow-xs">
          <div>
            <h1 className={`${microgrammaBold.className} text-2xl font-bold text-[#2A2720] tracking-tight flex items-center gap-2`}>
              <RotateCcw className="w-7 h-7 text-[#2A2720]" />
              Returns, Refunds & Inspections
            </h1>
            <p className="text-xs text-[#52615B] mt-1">
              Section 4.7: Manage return authorizations, reverse courier pickups, warehouse inspections, customer refunds, and warranty claims.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                activeTab === 'returns' ? setShowCreateReturn(true) : setShowCreateClaim(true)
              }
              className="px-3.5 py-2 text-xs font-bold bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] rounded-xl transition-colors flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {activeTab === 'returns' ? 'New Return' : 'New Claim'}
            </button>
            <div className="flex items-center gap-1.5 bg-[#EAF2EF] border border-[#A3B197]/60 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('returns')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                activeTab === 'returns'
                  ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                  : 'text-[#263431]/80 hover:text-[#2A2720]'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Returns
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('warranty')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                activeTab === 'warranty'
                  ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                  : 'text-[#263431]/80 hover:text-[#2A2720]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Warranty Claims
            </button>
            </div>
          </div>
        </div>

        {activeTab === 'warranty' && (
          <div className="space-y-4">
            <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 p-4 rounded-2xl border border-[#A3B197]/60 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#52615B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search claim #, serial #, or email..."
                  value={warrantySearch}
                  onChange={(e) => setWarrantySearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-xs text-[#263431] placeholder:text-[#52615B] border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5 bg-[#EAF2EF] border border-[#A3B197]/60 p-1.5 rounded-2xl">
                {['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'REPLACED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setWarrantyStatusFilter(st)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl font-michroma transition-colors ${
                      warrantyStatusFilter === st
                        ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                        : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
                    }`}
                  >
                    {st === 'ALL' ? 'All' : st.toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 rounded-2xl border border-white/85 ring-1 ring-[#101817]/[0.06] shadow-xs overflow-hidden">
              {warrantyLoading ? (
                <div className="p-12 text-center text-sm text-[#52615B]">Loading warranty claims...</div>
              ) : warrantyClaims.length === 0 ? (
                <div className="p-12 text-center">
                  <ShieldCheck className="w-12 h-12 text-[#839D92] mx-auto mb-3" />
                  <h3 className={`${microgrammaBold.className} text-base font-semibold text-[#2A2720]`}>
                    No warranty claims found
                  </h3>
                  <p className="text-xs text-[#52615B] mt-1">
                    Product warranty claims submitted by customers will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#EAF2EF]/70 text-[#263431] border-b border-[#A3B197]/50">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Claim #</th>
                        <th className="px-4 py-3 font-semibold">Customer</th>
                        <th className="px-4 py-3 font-semibold">Serial #</th>
                        <th className="px-4 py-3 font-semibold">Issue</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#A3B197]/30">
                      {warrantyClaims.map((claim) => (
                        <tr key={claim.id} className="hover:bg-[#EAF2EF]/30 transition-colors">
                          <td className="px-4 py-3 font-mono font-semibold text-[#2A2720]">
                            {claim.claimNumber}
                          </td>
                          <td className="px-4 py-3 text-[#263431]">
                            {claim.customer?.email || '—'}
                          </td>
                          <td className="px-4 py-3 font-mono text-[#52615B]">
                            {claim.serialNumber || '—'}
                          </td>
                          <td className="px-4 py-3 text-[#263431] max-w-xs truncate">
                            {claim.issueDescription}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]/60">
                              {claim.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveClaim(claim)
                                setClaimStatus(claim.status === 'PENDING' ? 'APPROVED' : claim.status)
                                setClaimResolutionNotes(claim.resolutionNotes || '')
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#101817] text-[#D5E24A] hover:bg-[#2A2720]"
                            >
                              Resolve
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'returns' && (<>

        {/* KPI Cards — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <KpiCard
            title="Total Returns"
            value={stats?.total ?? 0}
            icon={RotateCcw}
            isLoading={statsLoading}
            subtitle="All return requests"
          />

          <KpiCard
            title="Needs Review"
            value={stats?.requested ?? 0}
            icon={AlertCircle}
            variant="amber"
            isLoading={statsLoading}
            subtitle="Pending approval"
          />

          <KpiCard
            title="Approved / Pickup"
            value={stats?.approved ?? 0}
            icon={Truck}
            isLoading={statsLoading}
            subtitle="In transit to warehouse"
          />

          <KpiCard
            title="Item Received"
            value={stats?.received ?? 0}
            icon={Package}
            isLoading={statsLoading}
            subtitle="Pending inspection"
          />

          <KpiCard
            title="Refunded"
            value={stats?.refunded ?? 0}
            icon={CheckCircle}
            variant="emerald"
            isLoading={statsLoading}
            subtitle="Refund processed"
          />
        </div>

      {/* Search and Status Filters */}
      <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 p-4 rounded-2xl border border-[#A3B197]/60 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#52615B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search return #, order #, or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs text-[#263431] placeholder:text-[#52615B] border border-[#A3B197] rounded-xl focus:outline-none focus:border-[#2A2720] focus:ring-2 focus:ring-[#D5E24A]/50"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#EAF2EF] border border-[#A3B197]/60 p-1.5 rounded-2xl">
          {['ALL', 'REQUESTED', 'APPROVED', 'ITEM_RECEIVED', 'REFUNDED', 'REJECTED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl font-michroma transition-colors ${
                statusFilter === st
                  ? 'bg-[#101817] text-[#D5E24A] shadow-xs'
                  : 'text-[#263431]/80 hover:text-[#2A2720] hover:bg-white/70'
              }`}
            >
              {st === 'ALL' ? 'All' : st.replace('_', ' ').toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Returns Table */}
      <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 rounded-2xl border border-white/85 ring-1 ring-[#101817]/[0.06] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-[#52615B]">Loading return requests...</div>
        ) : returns.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="w-12 h-12 text-[#839D92] mx-auto mb-3" />
            <h3 className={`${microgrammaBold.className} text-base font-semibold text-[#2A2720]`}>No return requests found</h3>
            <p className="text-xs text-[#52615B] mt-1">
              Customer return requests and inspection cases will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EAF2EF] border-b border-[#A3B197]/60 text-[#2A2720] font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4 font-semibold">Return ID & Date</th>
                  <th className="py-3 px-4 font-semibold">Order Details</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Vendor Partner</th>
                  <th className="py-3 px-4 font-semibold">Reason & Issue</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 text-right font-semibold">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A3B197]/30">
                {returns.map((r) => {
                  return (
                    <tr key={r.id} className="hover:bg-[#EAF2EF]/40 transition-colors">
                      {/* Return ID & Date */}
                      <td className="py-3.5 px-4 font-medium text-[#263431]">
                        <span className="font-mono text-[#2A2720] font-bold block">{r.returnNumber}</span>
                        <span className="text-[0.6875rem] text-[#52615B] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {new Date(r.createdAt).toLocaleDateString('en-IN')}
                        </span>
                      </td>

                      {/* Order */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[#2A2720] font-semibold block">
                          #{r.order?.orderNumber}
                        </span>
                        <span className="text-[0.6875rem] text-[#52615B] font-mono">
                          ₹{Number(r.order?.totalAmount || 0).toFixed(2)}
                        </span>
                      </td>

                      {/* Customer */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#263431]">
                          {r.customer?.firstName} {r.customer?.lastName}
                        </div>
                        <span className="text-[0.6875rem] text-[#52615B] block truncate max-w-[140px]">
                          {r.customer?.email}
                        </span>
                      </td>

                      {/* Vendor */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#263431]">
                          {r.vendor?.businessName || 'OBPARK Direct'}
                        </div>
                      </td>

                      {/* Reason */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <span className="px-2 py-0.5 rounded text-xs font-bold uppercase bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]/40 block w-max mb-1">
                          {r.reason.replace('_', ' ')}
                        </span>
                        <p className="text-[0.6875rem] text-[#52615B] truncate">{r.description}</p>
                        {r.status === 'REJECTED' && r.inspectionNotes && (
                          <p className="text-[0.6875rem] text-[#B02E29] font-medium truncate mt-0.5" title={r.inspectionNotes}>
                            Rejection: {r.inspectionNotes}
                          </p>
                        )}
                        {r.refundBankDetails && (r.refundBankDetails.upiId || r.refundBankDetails.accountNumber) && (
                          <p className="text-[0.6875rem] text-[#27506A] font-medium truncate mt-0.5">
                            Refund to:{' '}
                            {r.refundBankDetails.upiId
                              ? r.refundBankDetails.upiId
                              : `A/C ${r.refundBankDetails.accountNumber} (${r.refundBankDetails.ifscCode})`}
                          </p>
                        )}
                        {r.evidenceImages?.length > 0 && (
                          <div className="flex items-center gap-1.5 mt-1.5">
                            {r.evidenceImages.slice(0, 3).map((img, idx) => (
                              <ReturnEvidenceThumb
                                key={`${r.id}-img-${idx}`}
                                src={img}
                                alt={`Return evidence ${idx + 1}`}
                                sizeClass="w-8 h-8"
                              />
                            ))}
                            {r.evidenceImages.length > 3 && (
                              <span className="text-[10px] font-semibold text-[#52615B]">
                                +{r.evidenceImages.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {r.status === 'REQUESTED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#E99A35]/15 text-[#8F5306] border border-[#E99A35]/30">
                            <Clock className="w-3 h-3" /> Requested
                          </span>
                        )}
                        {r.status === 'APPROVED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197]">
                            Approved
                          </span>
                        )}
                        {r.status === 'ITEM_RECEIVED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]">
                            Received
                          </span>
                        )}
                        {r.status === 'INSPECTED_RESTOCKED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]">
                            Restocked
                          </span>
                        )}
                        {r.status === 'REFUNDED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#23865A]/12 text-[#23865A] border border-[#23865A]/30">
                            <CheckCircle className="w-3 h-3" /> Refunded
                          </span>
                        )}
                        {r.status === 'REJECTED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#D94B45]/12 text-[#D94B45] border border-[#D94B45]/30">
                            <XCircle className="w-3 h-3" /> Rejected
                          </span>
                        )}
                        {r.status === 'PICKUP_SCHEDULED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197]">
                            <Truck className="w-3 h-3" /> Pickup Scheduled
                          </span>
                        )}
                        {r.status === 'REPLACEMENT_ISSUED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#23865A]/12 text-[#23865A] border border-[#23865A]/30">
                            Replacement Issued
                          </span>
                        )}
                        {r.status === 'CANCELLED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-[#52615B] border border-slate-200">
                            Cancelled
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => setDetailReturnId(r.id)}
                            className="px-2.5 py-1 text-[0.6875rem] font-medium rounded-md border border-[#A3B197] text-[#2A2720] hover:bg-[#EAF2EF] transition-colors inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" /> Details
                          </button>
                          <button
                            onClick={() => openAction(r, 'status')}
                            className="px-2.5 py-1 text-[0.6875rem] font-medium rounded-md border border-[#A3B197] text-[#263431] hover:bg-[#EAF2EF] transition-colors"
                          >
                            Status
                          </button>
                          <button
                            onClick={() => openAction(r, 'inspect')}
                            className="px-2.5 py-1 text-[0.6875rem] font-semibold rounded-md bg-[#EAF2EF] text-[#2A2720] border border-[#A3B197] hover:bg-[#D0DDD4]/50 transition-colors"
                          >
                            Inspect
                          </button>
                          {r.status !== 'REFUNDED' && r.status !== 'REJECTED' && r.status !== 'CANCELLED' && (
                            <button
                              onClick={() => openAction(r, 'refund')}
                              className="px-2.5 py-1 text-[0.6875rem] font-bold rounded-md bg-[#D5E24A] text-[#2A2720] hover:bg-[#C6D43B] transition-colors"
                            >
                              Refund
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

      {/* Modal: Status / Reverse Pickup */}
      {actionType === 'status' && activeReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 backdrop-blur-xs p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#101817]/[0.08] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
              Update Return Status — {activeReturn.returnNumber}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (newStatus === 'REJECTED' && !inspectionNotes.trim()) {
                  toast.error('Please enter a rejection reason for the customer.')
                  return
                }
                statusMutation.mutate({
                  id: activeReturn.id,
                  status: newStatus,
                  pickupCourier,
                  pickupAwb,
                  ...(newStatus === 'REJECTED'
                    ? { inspectionNotes: inspectionNotes.trim() }
                    : {}),
                })
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                >
                  <option value="APPROVED">Approve (Authorize Return)</option>
                  <option value="PICKUP_SCHEDULED">Pickup Scheduled</option>
                  <option value="ITEM_RECEIVED">Item Received at Warehouse</option>
                  <option value="REJECTED">Reject Return</option>
                  <option value="CANCELLED">Cancel</option>
                </select>
              </div>

              {newStatus === 'REJECTED' && (
                <div>
                  <label className="text-xs font-semibold text-[#263431] block mb-1">
                    Rejection Reason *
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={inspectionNotes}
                    onChange={(e) => setInspectionNotes(e.target.value)}
                    placeholder="Explain why this return request is being declined (shown to customer)..."
                    className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                  />
                </div>
              )}

              {newStatus !== 'REJECTED' && newStatus !== 'CANCELLED' && (
                <>
                  <div>
                    <label className="text-xs font-semibold text-[#263431] block mb-1">
                      Reverse Pickup Courier
                    </label>
                    <input
                      type="text"
                      value={pickupCourier}
                      onChange={(e) => setPickupCourier(e.target.value)}
                      className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#263431] block mb-1">
                      Reverse Tracking / AWB #
                    </label>
                    <input
                      type="text"
                      value={pickupAwb}
                      onChange={(e) => setPickupAwb(e.target.value)}
                      placeholder="e.g. REV-9988221"
                      className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={statusMutation.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-[#D5E24A] text-[#2A2720] rounded-lg hover:bg-[#C6D43B]"
                >
                  {statusMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Inspection & Restocking */}
      {actionType === 'inspect' && activeReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 backdrop-blur-xs p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#101817]/[0.08] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
              Warehouse Inspection — {activeReturn.returnNumber}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                inspectMutation.mutate({
                  id: activeReturn.id,
                  inspectionNotes,
                  isRestocked,
                })
              }}
              className="space-y-3"
            >
              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">
                  Inspection Checklist & Condition Notes *
                </label>
                <textarea
                  required
                  rows={3}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder="Verify original seal, check for cosmetic scratches, electrical testing..."
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="restock"
                  checked={isRestocked}
                  onChange={(e) => setIsRestocked(e.target.checked)}
                  className="rounded accent-[#2A2720]"
                />
                <label htmlFor="restock" className="text-xs font-medium text-[#263431]">
                  Item in good condition — restock into available warehouse inventory
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inspectMutation.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-[#D5E24A] text-[#2A2720] rounded-lg hover:bg-[#C6D43B]"
                >
                  {inspectMutation.isPending ? 'Recording...' : 'Confirm Inspection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Process Refund */}
      {actionType === 'refund' && activeReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 backdrop-blur-xs p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#101817]/[0.08] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720] flex items-center gap-2`}>
              <DollarSign className="w-5 h-5 text-[#23865A]" />
              Issue Customer Refund — {activeReturn.returnNumber}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                refundMutation.mutate({
                  id: activeReturn.id,
                  refundAmount,
                  refundRef,
                  isVendorResponsible,
                })
              }}
              className="space-y-3"
            >
              {activeReturn.refundBankDetails &&
                (activeReturn.refundBankDetails.upiId || activeReturn.refundBankDetails.accountNumber) && (
                  <div className="p-3 rounded-xl bg-[#3B6D8C]/10 border border-[#3B6D8C]/30 text-xs text-[#263431] space-y-1">
                    <p className="font-bold text-[#27506A]">COD Refund Destination</p>
                    {activeReturn.refundBankDetails.accountHolderName && (
                      <p>Holder: <span className="font-semibold">{activeReturn.refundBankDetails.accountHolderName}</span></p>
                    )}
                    {activeReturn.refundBankDetails.accountNumber && (
                      <p className="font-mono">A/C: <span className="font-semibold">{activeReturn.refundBankDetails.accountNumber}</span></p>
                    )}
                    {activeReturn.refundBankDetails.ifscCode && (
                      <p className="font-mono">IFSC: <span className="font-semibold">{activeReturn.refundBankDetails.ifscCode}</span></p>
                    )}
                    {activeReturn.refundBankDetails.upiId && (
                      <p className="font-mono">UPI: <span className="font-semibold">{activeReturn.refundBankDetails.upiId}</span></p>
                    )}
                  </div>
                )}
              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">
                  Refund Amount (₹) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg font-semibold focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">
                  Gateway / Bank Refund Reference (UTR) *
                </label>
                <input
                  type="text"
                  required
                  value={refundRef}
                  onChange={(e) => setRefundRef(e.target.value.toUpperCase())}
                  placeholder="e.g. RFND-9928172"
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="vendorResp"
                  checked={isVendorResponsible}
                  onChange={(e) => setIsVendorResponsible(e.target.checked)}
                  className="rounded accent-[#2A2720]"
                />
                <label htmlFor="vendorResp" className="text-xs text-[#263431]">
                  Deduct refund value from vendor payout ledger (Vendor defect / fault)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={refundMutation.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-[#23865A] text-white rounded-lg hover:bg-[#1C6D49]"
                >
                  {refundMutation.isPending ? 'Processing...' : 'Confirm Refund'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>)}

      {/* Warranty Claim Resolve Modal */}
      {activeClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 rounded-2xl border border-white/90 ring-1 ring-[#101817]/[0.08] shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
              Resolve Claim {activeClaim.claimNumber}
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                resolveClaimMutation.mutate({
                  id: activeClaim.id,
                  status: claimStatus,
                  resolutionNotes: claimResolutionNotes,
                })
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Status</label>
                <select
                  value={claimStatus}
                  onChange={(e) => setClaimStatus(e.target.value)}
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A]"
                >
                  <option value="APPROVED">Approved</option>
                  <option value="REPLACED">Replaced</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="PENDING">Pending</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">
                  Resolution Notes
                </label>
                <textarea
                  rows={3}
                  value={claimResolutionNotes}
                  onChange={(e) => setClaimResolutionNotes(e.target.value)}
                  placeholder="Enter resolution summary..."
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={() => setActiveClaim(null)}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resolveClaimMutation.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-[#101817] text-[#D5E24A] rounded-lg hover:bg-[#2A2720]"
                >
                  {resolveClaimMutation.isPending ? 'Saving...' : 'Save Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Return Request Modal */}
      {showCreateReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 rounded-2xl border border-white/90 ring-1 ring-[#101817]/[0.08] shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
              Create Return Request
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createReturnMutation.mutate({
                  orderId: newReturnForm.orderId.trim(),
                  orderItemId: newReturnForm.orderItemId.trim(),
                  customerId: newReturnForm.customerId.trim(),
                  reason: newReturnForm.reason,
                  description: newReturnForm.description.trim(),
                })
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Order ID / Number *</label>
                <input
                  required
                  value={newReturnForm.orderId}
                  onChange={(e) => setNewReturnForm((p) => ({ ...p, orderId: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Order Item ID *</label>
                <input
                  required
                  value={newReturnForm.orderItemId}
                  onChange={(e) => setNewReturnForm((p) => ({ ...p, orderItemId: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Customer ID *</label>
                <input
                  required
                  value={newReturnForm.customerId}
                  onChange={(e) => setNewReturnForm((p) => ({ ...p, customerId: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Reason</label>
                <select
                  value={newReturnForm.reason}
                  onChange={(e) => setNewReturnForm((p) => ({ ...p, reason: e.target.value }))}
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                >
                  <option value="DEFECTIVE">Defective</option>
                  <option value="WRONG_ITEM">Wrong Item</option>
                  <option value="DAMAGED_IN_TRANSIT">Damaged in Transit</option>
                  <option value="NOT_AS_DESCRIBED">Not as Described</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Description *</label>
                <textarea
                  required
                  rows={3}
                  value={newReturnForm.description}
                  onChange={(e) => setNewReturnForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={() => setShowCreateReturn(false)}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createReturnMutation.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-[#101817] text-[#D5E24A] rounded-lg hover:bg-[#2A2720]"
                >
                  {createReturnMutation.isPending ? 'Creating...' : 'Create Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Warranty Claim Modal */}
      {showCreateClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 rounded-2xl border border-white/90 ring-1 ring-[#101817]/[0.08] shadow-xl w-full max-w-md p-6 space-y-4">
            <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
              Create Warranty Claim
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createClaimMutation.mutate({
                  productId: newClaimForm.productId.trim(),
                  orderId: newClaimForm.orderId.trim() || undefined,
                  customerId: newClaimForm.customerId.trim(),
                  serialNumber: newClaimForm.serialNumber.trim() || undefined,
                  issueDescription: newClaimForm.issueDescription.trim(),
                })
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Product ID *</label>
                <input
                  required
                  value={newClaimForm.productId}
                  onChange={(e) => setNewClaimForm((p) => ({ ...p, productId: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Order ID (Optional)</label>
                <input
                  value={newClaimForm.orderId}
                  onChange={(e) => setNewClaimForm((p) => ({ ...p, orderId: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Customer ID *</label>
                <input
                  required
                  value={newClaimForm.customerId}
                  onChange={(e) => setNewClaimForm((p) => ({ ...p, customerId: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Serial Number (Optional)</label>
                <input
                  value={newClaimForm.serialNumber}
                  onChange={(e) => setNewClaimForm((p) => ({ ...p, serialNumber: e.target.value }))}
                  className="w-full px-3 py-2 text-xs font-mono text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263431] mb-1">Issue Description *</label>
                <textarea
                  required
                  rows={3}
                  value={newClaimForm.issueDescription}
                  onChange={(e) => setNewClaimForm((p) => ({ ...p, issueDescription: e.target.value }))}
                  className="w-full px-3 py-2 text-xs text-[#263431] border border-[#A3B197] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={() => setShowCreateClaim(false)}
                  className="px-3 py-1.5 text-xs text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createClaimMutation.isPending}
                  className="px-4 py-1.5 text-xs font-bold bg-[#101817] text-[#D5E24A] rounded-lg hover:bg-[#2A2720]"
                >
                  {createClaimMutation.isPending ? 'Creating...' : 'Create Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Return Full Details Modal (GET /admin/returns/:id) */}
      {detailReturnId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 backdrop-blur-xs p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#101817]/[0.08] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720]`}>
                Return Details
              </h3>
              <button
                type="button"
                onClick={() => setDetailReturnId(null)}
                className="text-xs text-[#52615B] hover:text-[#2A2720]"
              >
                Close
              </button>
            </div>
            {detailLoading ? (
              <p className="text-xs text-[#52615B] py-6 text-center">Loading return details...</p>
            ) : detailReturn ? (
              <div className="space-y-3 text-xs text-[#263431]">
                <div className="grid grid-cols-2 gap-3 bg-[#EAF2EF]/60 border border-[#A3B197]/40 rounded-xl p-3">
                  <div>
                    <span className="text-[#52615B] block">Return #</span>
                    <span className="font-mono font-bold text-[#2A2720]">{detailReturn.returnNumber}</span>
                  </div>
                  <div>
                    <span className="text-[#52615B] block">Order #</span>
                    <span className="font-mono font-bold text-[#2A2720]">#{detailReturn.order?.orderNumber}</span>
                  </div>
                  <div>
                    <span className="text-[#52615B] block">Status</span>
                    <span className="font-bold text-[#2A2720]">{detailReturn.status}</span>
                  </div>
                  <div>
                    <span className="text-[#52615B] block">Vendor</span>
                    <span className="font-semibold">{detailReturn.vendor?.businessName || 'OBPARK Direct'}</span>
                  </div>
                </div>
                <div className="space-y-1.5 border-t border-[#A3B197]/40 pt-3">
                  <p><span className="text-[#52615B]">Customer:</span> {detailReturn.customer?.firstName} {detailReturn.customer?.lastName} ({detailReturn.customer?.email || '—'})</p>
                  <p><span className="text-[#52615B]">Reason:</span> {detailReturn.reason}</p>
                  <p><span className="text-[#52615B]">Description:</span> {detailReturn.description || '—'}</p>
                  <p><span className="text-[#52615B]">Pickup Courier / AWB:</span> {detailReturn.pickupCourier || '—'} / {detailReturn.pickupAwb || '—'}</p>
                  <p>
                    <span className="text-[#52615B]">
                      {detailReturn.status === 'REJECTED' ? 'Rejection Reason:' : 'Inspection Notes:'}
                    </span>{' '}
                    <span className={detailReturn.status === 'REJECTED' && detailReturn.inspectionNotes ? 'text-[#B02E29] font-medium' : ''}>
                      {detailReturn.inspectionNotes || '—'}
                    </span>
                  </p>
                  <p><span className="text-[#52615B]">Refund:</span> {detailReturn.refundAmount ? `₹${Number(detailReturn.refundAmount).toLocaleString('en-IN')} (${detailReturn.refundRef || 'No Ref'})` : 'Pending'}</p>
                  {detailReturn.refundBankDetails &&
                    (detailReturn.refundBankDetails.upiId || detailReturn.refundBankDetails.accountNumber) && (
                      <div className="p-3 rounded-xl bg-[#3B6D8C]/10 border border-[#3B6D8C]/30 space-y-1">
                        <span className="font-bold text-[#27506A] block">COD Refund Bank / UPI Details</span>
                        {detailReturn.refundBankDetails.accountHolderName && (
                          <p><span className="text-[#52615B]">Account Holder:</span> {detailReturn.refundBankDetails.accountHolderName}</p>
                        )}
                        {detailReturn.refundBankDetails.accountNumber && (
                          <p className="font-mono"><span className="text-[#52615B] font-sans">Account Number:</span> {detailReturn.refundBankDetails.accountNumber}</p>
                        )}
                        {detailReturn.refundBankDetails.ifscCode && (
                          <p className="font-mono"><span className="text-[#52615B] font-sans">IFSC Code:</span> {detailReturn.refundBankDetails.ifscCode}</p>
                        )}
                        {detailReturn.refundBankDetails.upiId && (
                          <p className="font-mono"><span className="text-[#52615B] font-sans">UPI ID:</span> {detailReturn.refundBankDetails.upiId}</p>
                        )}
                      </div>
                    )}
                  <div className="pt-2 border-t border-[#A3B197]/40">
                    <span className="text-[#52615B] block mb-2">
                      Uploaded Photos ({detailReturn.evidenceImages?.length || 0})
                    </span>
                    {detailReturn.evidenceImages?.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {detailReturn.evidenceImages.map((img, idx) => (
                          <ReturnEvidenceThumb
                            key={`${detailReturn.id}-detail-img-${idx}`}
                            src={img}
                            alt={`Return photo ${idx + 1}`}
                            sizeClass="w-20 h-20"
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="text-[#52615B] italic">No photos uploaded by customer.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#D94B45] py-4 text-center">Failed to load return details.</p>
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
