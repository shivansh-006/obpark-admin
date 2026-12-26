'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { microgrammaBold } from '@/lib/fonts'
import { Header } from '@/components/admin/layout/Header'
import { KpiCard } from '@/components/ui/KpiCard'
import { toast } from '@/lib/toast'
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  CheckCircle2,
  Clock,
  Download,
  Building,
  ArrowRight,
  X,
  FileSpreadsheet,
  Search,
} from 'lucide-react'

interface VendorLedgerSummary {
  vendorId: string
  businessName: string
  contactPerson: string
  email: string
  phone: string
  commissionRate: number
  bankAccountNo?: string
  bankIfsc?: string
  bankName?: string
  upiId?: string
  isActive: boolean
  totalShipments: number
  fulfilledShipments: number
  grossSales: number
  platformFee: number
  netPayable: number
  pendingAmount: number
  eligibleAmount: number
  settledAmount: number
}

interface PayoutsResponse {
  kpis: {
    totalGrossSales: number
    totalPlatformFee: number
    totalNetPayable: number
    totalSettledAmount: number
    totalEligibleAmount: number
    totalPendingAmount: number
    activeVendorsCount: number
  }
  ledger: VendorLedgerSummary[]
}

interface VendorShipmentDetail {
  id: string
  orderNumber: string
  orderStatus: string
  subtotal: number
  commissionRate: number
  platformFee: number
  netPayable: number
  status: 'PENDING' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED'
  payoutStatus: 'PENDING' | 'ELIGIBLE' | 'SETTLED'
  settlementRef?: string
  settlementDate?: string
  createdAt: string
  deliveredAt?: string
}

interface VendorDetailsResponse {
  vendor: {
    id: string
    businessName: string
    contactPerson: string
    email: string
    phone: string
    commissionRate: number
    bankAccountNo?: string
    bankIfsc?: string
    bankName?: string
    upiId?: string
  }
  shipments: VendorShipmentDetail[]
}

export default function PayoutsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null)

  // Settlement Form State
  const [activeShipmentId, setActiveShipmentId] = useState<string | null>(null)
  const [settlementRef, setSettlementRef] = useState('')
  const [settlementNotes, setSettlementNotes] = useState('')

  // Query Payout Summary
  const { data, isLoading } = useQuery<PayoutsResponse>({
    queryKey: ['admin', 'payouts'],
    queryFn: () => api.get<PayoutsResponse>('/admin/payouts'),
  })

  // Query Vendor Breakdown Details (when a vendor is selected)
  const { data: vendorDetails, isLoading: isLoadingDetails } = useQuery<VendorDetailsResponse>({
    queryKey: ['admin', 'payouts', 'vendor', selectedVendorId],
    queryFn: () => api.get<VendorDetailsResponse>(`/admin/payouts/vendor/${selectedVendorId}`),
    enabled: !!selectedVendorId,
  })

  // Settle Mutation
  const settleMutation = useMutation({
    mutationFn: ({
      shipmentId,
      settlementRef,
      notes,
    }: {
      shipmentId: string
      settlementRef: string
      notes?: string
    }) =>
      api.post(`/admin/payouts/settle/${shipmentId}`, {
        settlementRef,
        notes,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'payouts'] })
      queryClient.invalidateQueries({ queryKey: ['admin', 'shipments'] })
      toast.success('Settlement recorded successfully')
      setActiveShipmentId(null)
      setSettlementRef('')
      setSettlementNotes('')
    },
    onError: (err: any) => {
      toast.error(err.message || 'Failed to record settlement')
    },
  })

  const ledger = data?.ledger || []
  const kpis = data?.kpis || {
    totalGrossSales: 0,
    totalPlatformFee: 0,
    totalNetPayable: 0,
    totalSettledAmount: 0,
    totalEligibleAmount: 0,
    totalPendingAmount: 0,
    activeVendorsCount: 0,
  }

  const filteredLedger = ledger.filter((v) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      v.businessName.toLowerCase().includes(q) ||
      v.contactPerson.toLowerCase().includes(q) ||
      v.email.toLowerCase().includes(q)
    )
  })

  // CSV Export
  const handleExportCsv = () => {
    if (ledger.length === 0) return
    const headers = [
      'Vendor ID',
      'Business Name',
      'Contact Person',
      'Email',
      'Phone',
      'Commission Rate (%)',
      'Fulfilled Shipments',
      'Total Shipments',
      'Gross Sales (INR)',
      'Platform Commission (INR)',
      'Net Payable (INR)',
      'Settled Amount (INR)',
      'Eligible Amount (INR)',
      'Pending Amount (INR)',
    ]

    const rows = ledger.map((v) => [
      v.vendorId,
      `"${v.businessName.replace(/"/g, '""')}"`,
      `"${v.contactPerson.replace(/"/g, '""')}"`,
      v.email,
      v.phone,
      v.commissionRate,
      v.fulfilledShipments,
      v.totalShipments,
      v.grossSales.toFixed(2),
      v.platformFee.toFixed(2),
      v.netPayable.toFixed(2),
      v.settledAmount.toFixed(2),
      v.eligibleAmount.toFixed(2),
      v.pendingAmount.toFixed(2),
    ])

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `OBPARK_Vendor_Payout_Ledger_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleConfirmSettle = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeShipmentId) return
    if (!settlementRef.trim()) {
      toast.warning('Please enter a Bank UTR or Transaction Reference number.')
      return
    }

    settleMutation.mutate({
      shipmentId: activeShipmentId,
      settlementRef: settlementRef.trim(),
      notes: settlementNotes.trim() || undefined,
    })
  }

  return (
    <div className="min-h-screen">
      <Header title="Vendor Payouts" />

      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/62 backdrop-blur-xl backdrop-saturate-150 p-6 rounded-2xl border border-[#A3B197]/60 shadow-xs">
          <div>
            <h1 className={`${microgrammaBold.className} text-2xl font-bold text-[#2A2720] tracking-tight flex items-center gap-2`}>
              <DollarSign className="w-7 h-7 text-[#2A2720]" />
              Vendor Payout Ledger & Settlement
            </h1>
            <p className="text-xs text-[#52615B] mt-1">
              Financial reconciliation, commission retention, and net vendor settlement tracking.
            </p>
          </div>

          <button
            onClick={handleExportCsv}
            disabled={ledger.length === 0}
            className="border border-[#A3B197] bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors disabled:opacity-50 shadow-2xs"
          >
            <Download className="w-4 h-4 text-[#2A2720]" />
            Export Ledger (CSV)
          </button>
        </div>

        {/* KPI Cards — fluid stretching with CSS Grid auto-fit */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <KpiCard
            title="Total Gross Sales"
            value={`₹${kpis.totalGrossSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
            icon={TrendingUp}
            isLoading={isLoading}
            subtitle="Total value processed"
          />

          <KpiCard
            title="OBPark Commission"
            value={`₹${kpis.totalPlatformFee.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
            icon={DollarSign}
            variant="emerald"
            isLoading={isLoading}
            subtitle="Platform retention fee"
          />

          <KpiCard
            title="Net Vendor Payable"
            value={`₹${kpis.totalNetPayable.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
            icon={Building}
            isLoading={isLoading}
            subtitle="Total vendor share"
          />

          <KpiCard
            title="Settled"
            value={`₹${kpis.totalSettledAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
            icon={CheckCircle2}
            variant="emerald"
            isLoading={isLoading}
            subtitle="Transferred to vendors"
          />

          <KpiCard
            title="Eligible"
            value={`₹${kpis.totalEligibleAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
            icon={CreditCard}
            isLoading={isLoading}
            subtitle="Ready for payout"
          />

          <KpiCard
            title="In-Transit"
            value={`₹${kpis.totalPendingAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}
            icon={Clock}
            variant="amber"
            isLoading={isLoading}
            subtitle="Awaiting delivery confirmation"
          />
        </div>

      {/* Search and Table */}
      <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 p-4 rounded-2xl border border-[#A3B197]/60 shadow-xs flex justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#52615B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search vendor name, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs text-[#263431] placeholder:text-[#52615B] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
          />
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 rounded-2xl border border-white/85 ring-1 ring-[#101817]/[0.06] shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-[#52615B]">Loading payout ledger...</div>
        ) : filteredLedger.length === 0 ? (
          <div className="p-12 text-center">
            <FileSpreadsheet className="w-12 h-12 text-[#839D92] mx-auto mb-3" />
            <h3 className={`${microgrammaBold.className} text-base font-semibold text-[#2A2720]`}>No ledger entries</h3>
            <p className="text-sm text-[#52615B] mt-1">
              Ledger calculations are automatically generated as vendor shipments are created.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EAF2EF] border-b border-[#A3B197]/60 text-[#2A2720] font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Vendor Partner</th>
                  <th className="py-3 px-4">Shipments</th>
                  <th className="py-3 px-4">Comm. %</th>
                  <th className="py-3 px-4">Gross Sales</th>
                  <th className="py-3 px-4">OBPark Fee</th>
                  <th className="py-3 px-4">Net Payable</th>
                  <th className="py-3 px-4">Settled</th>
                  <th className="py-3 px-4">Eligible</th>
                  <th className="py-3 px-4">Pending</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#A3B197]/30">
                {filteredLedger.map((v) => (
                  <tr key={v.vendorId} className="hover:bg-[#EAF2EF]/40 transition-colors">
                    {/* Vendor */}
                    <td className="py-3.5 px-4 font-medium text-[#263431]">
                      <div className="font-semibold text-[#263431]">{v.businessName}</div>
                      <div className="text-[0.6875rem] text-[#52615B]">{v.contactPerson} • {v.phone}</div>
                    </td>

                    {/* Shipments */}
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#263431]">{v.fulfilledShipments}</span>
                      <span className="text-[#52615B]"> / {v.totalShipments}</span>
                    </td>

                    {/* Comm Rate */}
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#2A2720]">
                      {v.commissionRate}%
                    </td>

                    {/* Gross */}
                    <td className="py-3.5 px-4 font-semibold text-[#263431] font-mono">
                      ₹{v.grossSales.toFixed(2)}
                    </td>

                    {/* Platform Fee */}
                    <td className="py-3.5 px-4 font-semibold text-[#23865A] font-mono">
                      ₹{v.platformFee.toFixed(2)}
                    </td>

                    {/* Net Payable */}
                    <td className="py-3.5 px-4 font-bold text-[#263431] font-mono">
                      ₹{v.netPayable.toFixed(2)}
                    </td>

                    {/* Settled */}
                    <td className="py-3.5 px-4 text-[#23865A] font-semibold font-mono">
                      ₹{v.settledAmount.toFixed(2)}
                    </td>

                    {/* Eligible */}
                    <td className="py-3.5 px-4">
                      {v.eligibleAmount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[0.6875rem] font-bold bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197] font-mono">
                          ₹{v.eligibleAmount.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-[#52615B] font-mono">₹0.00</span>
                      )}
                    </td>

                    {/* Pending */}
                    <td className="py-3.5 px-4 text-[#8F5306] font-mono font-semibold">
                      ₹{v.pendingAmount.toFixed(2)}
                    </td>

                    {/* Action */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedVendorId(v.vendorId)}
                        className="px-3 py-1.5 rounded-lg bg-[#101817] hover:bg-[#2A2720] text-[#D5E24A] font-semibold inline-flex items-center gap-1 shadow-xs transition-colors"
                      >
                        Breakdown <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Vendor Payout Detail & Settlement Modal */}
      {selectedVendorId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#101817]/60 backdrop-blur-xs p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#101817]/[0.08] rounded-2xl max-w-4xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-[#A3B197]/40 pb-4">
              <div>
                <h3 className={`${microgrammaBold.className} text-lg font-bold text-[#2A2720] flex items-center gap-2`}>
                  <Building className="w-5 h-5 text-[#2A2720]" />
                  {vendorDetails?.vendor.businessName || 'Vendor Payout Ledger'}
                </h3>
                <p className="text-xs text-[#52615B] mt-0.5">
                  Contact: {vendorDetails?.vendor.contactPerson} ({vendorDetails?.vendor.phone}) • Comm. Rate:{' '}
                  {vendorDetails?.vendor.commissionRate}%
                </p>
              </div>
              <button
                onClick={() => setSelectedVendorId(null)}
                className="p-1 rounded-lg text-[#52615B] hover:text-[#2A2720] hover:bg-[#EAF2EF]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Vendor Bank Details Card */}
            {vendorDetails?.vendor && (
              <div className="bg-[#EAF2EF] p-4 rounded-xl border border-[#A3B197]/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-[#52615B] block font-medium">Bank Name</span>
                  <span className="font-semibold text-[#263431]">
                    {vendorDetails.vendor.bankName || 'Not Provided'}
                  </span>
                </div>
                <div>
                  <span className="text-[#52615B] block font-medium">Account Number</span>
                  <span className="font-semibold font-mono text-[#263431]">
                    {vendorDetails.vendor.bankAccountNo || 'Not Provided'}
                  </span>
                </div>
                <div>
                  <span className="text-[#52615B] block font-medium">IFSC Code</span>
                  <span className="font-semibold font-mono text-[#263431]">
                    {vendorDetails.vendor.bankIfsc || 'Not Provided'}
                  </span>
                </div>
                <div>
                  <span className="text-[#52615B] block font-medium">UPI ID</span>
                  <span className="font-semibold font-mono text-[#263431]">
                    {vendorDetails.vendor.upiId || 'Not Provided'}
                  </span>
                </div>
              </div>
            )}

            {/* Shipments List */}
            <div className="space-y-2">
              <h4 className={`${microgrammaBold.className} text-xs font-bold text-[#2A2720] uppercase tracking-wider`}>
                Fulfilled Shipments & Settlement Status
              </h4>

              {isLoadingDetails ? (
                <div className="p-8 text-center text-xs text-[#52615B]">Loading shipments...</div>
              ) : !vendorDetails?.shipments || vendorDetails.shipments.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#52615B]">
                  No shipments recorded for this vendor yet.
                </div>
              ) : (
                <div className="border border-[#A3B197]/60 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#EAF2EF] border-b border-[#A3B197]/60 text-[#2A2720] font-semibold">
                        <th className="py-2.5 px-3">Order #</th>
                        <th className="py-2.5 px-3">Delivery Status</th>
                        <th className="py-2.5 px-3">Gross</th>
                        <th className="py-2.5 px-3">OBPark Fee</th>
                        <th className="py-2.5 px-3">Net Due</th>
                        <th className="py-2.5 px-3">Payout Status</th>
                        <th className="py-2.5 px-3 text-right">Settlement Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#A3B197]/30">
                      {vendorDetails.shipments.map((s) => (
                        <tr key={s.id} className="hover:bg-[#EAF2EF]/40">
                          <td className="py-2.5 px-3 font-medium text-[#2A2720] font-mono">
                            #{s.orderNumber}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="text-[#263431] font-medium">{s.status}</span>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#263431] font-mono">
                            ₹{s.subtotal.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 text-[#23865A] font-mono">
                            ₹{s.platformFee.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-[#263431] font-mono">
                            ₹{s.netPayable.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3">
                            {s.payoutStatus === 'SETTLED' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#23865A]/12 text-[#23865A] border border-[#23865A]/30">
                                <CheckCircle2 className="w-2.5 h-2.5" /> SETTLED
                              </span>
                            )}
                            {s.payoutStatus === 'ELIGIBLE' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#D5E24A]/35 text-[#2A2720] border border-[#A3B197]">
                                <CreditCard className="w-2.5 h-2.5" /> ELIGIBLE
                              </span>
                            )}
                            {s.payoutStatus === 'PENDING' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-[#E99A35]/15 text-[#8F5306] border border-[#E99A35]/30">
                                <Clock className="w-2.5 h-2.5" /> PENDING
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {s.payoutStatus === 'SETTLED' ? (
                              <div className="text-xs text-[#52615B]">
                                <span className="font-mono text-[#23865A] font-semibold block">
                                  Ref: {s.settlementRef}
                                </span>
                                {s.settlementDate && (
                                  <span>
                                    {new Date(s.settlementDate).toLocaleDateString('en-IN')}
                                  </span>
                                )}
                              </div>
                            ) : s.payoutStatus === 'ELIGIBLE' ? (
                              <button
                                onClick={() => setActiveShipmentId(s.id)}
                                className="px-2.5 py-1 rounded-md bg-[#23865A] hover:bg-[#1C6D49] text-white font-semibold text-[0.6875rem] transition-colors shadow-xs"
                              >
                                Mark Settled
                              </button>
                            ) : (
                              <span className="text-xs text-[#52615B] italic">
                                Awaiting Delivery
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Close Modal Button */}
            <div className="flex justify-end pt-3 border-t border-[#A3B197]/40">
              <button
                onClick={() => setSelectedVendorId(null)}
                className="px-4 py-2 text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settle Shipment Input Modal */}
      {activeShipmentId && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-[#101817]/65 backdrop-blur-xs p-4">
          <div className="bg-white/80 backdrop-blur-2xl backdrop-saturate-150 border border-white/90 ring-1 ring-[#101817]/[0.08] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4">
            <div>
              <h3 className={`${microgrammaBold.className} text-base font-bold text-[#2A2720] flex items-center gap-2`}>
                <CheckCircle2 className="w-5 h-5 text-[#23865A]" />
                Record Vendor Bank Transfer
              </h3>
              <p className="text-xs text-[#52615B] mt-1">
                Enter the Bank Transfer / NEFT / IMPS / UPI transaction reference to record this settlement.
              </p>
            </div>

            <form onSubmit={handleConfirmSettle} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">
                  Bank UTR / Transaction Ref *
                </label>
                <input
                  type="text"
                  required
                  value={settlementRef}
                  onChange={(e) => setSettlementRef(e.target.value.toUpperCase())}
                  placeholder="e.g. UTR1928374829"
                  className="w-full px-3 py-2 text-sm font-mono text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#263431] block mb-1">
                  Internal Notes (Optional)
                </label>
                <input
                  type="text"
                  value={settlementNotes}
                  onChange={(e) => setSettlementNotes(e.target.value)}
                  placeholder="e.g. Settled via HDFC NetBanking"
                  className="w-full px-3 py-2 text-sm text-[#263431] border border-[#A3B197] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D5E24A] focus:border-[#2A2720]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#A3B197]/40">
                <button
                  type="button"
                  onClick={() => setActiveShipmentId(null)}
                  className="px-3 py-1.5 text-xs font-semibold text-[#263431] hover:bg-[#EAF2EF] rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={settleMutation.isPending}
                  className="px-3 py-1.5 text-xs font-bold bg-[#D5E24A] hover:bg-[#C6D43B] text-[#2A2720] rounded-lg transition-colors shadow-xs"
                >
                  {settleMutation.isPending ? 'Saving...' : 'Confirm Settlement'}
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
