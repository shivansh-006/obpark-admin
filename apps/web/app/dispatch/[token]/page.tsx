'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Image from 'next/image'
import { microgrammaBold } from '@/lib/fonts'
import { getBaseUrl } from '@/lib/api'
import {
  Package,
  Truck,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Clock,
  Phone,
  ShieldCheck,
} from 'lucide-react'

const COURIER_OPTIONS = [
  'Delhivery',
  'BlueDart',
  'DTDC',
  'India Post',
  'Ekart Logistics',
  'XpressBees',
  'Shadowfax',
  'Professional Couriers',
  'Other',
]

interface ShipmentData {
  shipmentId: string
  orderNumber: string
  vendorName: string
  status: string
  items: Array<{
    name: string
    sku?: string
    quantity: number
    unitPrice: number
    totalPrice: number
    variant?: string
  }>
  subtotal: number
  customer: {
    name: string
    phone: string
    streetAddress: string
    city: string
    state: string
    postalCode: string
  }
  courierName?: string
  trackingNumber?: string
  dispatchedAt?: string
  isDispatched: boolean
}

export default function DispatchPortalPage() {
  const params = useParams()
  const token = params.token as string

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<ShipmentData | null>(null)

  const [courierName, setCourierName] = useState('Delhivery')
  const [customCourier, setCustomCourier] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const apiUrl = getBaseUrl()

  useEffect(() => {
    if (!token) return
    fetch(`${apiUrl}/dispatch/${token}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}))
          throw new Error(err.message || 'Invalid or expired dispatch link')
        }
        return res.json()
      })
      .then((shipment: ShipmentData) => {
        setData(shipment)
        if (shipment.isDispatched) {
          setSubmitSuccess(true)
        }
      })
      .catch((err) => {
        setError(err.message)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [token, apiUrl])

  const handleConfirmDispatch = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)
    const finalCourier = courierName === 'Other' ? customCourier.trim() : courierName
    if (!finalCourier) {
      setSubmitError('Please specify the courier partner.')
      return
    }
    if (!trackingNumber.trim()) {
      setSubmitError('Please enter a valid AWB / Tracking number.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch(`${apiUrl}/dispatch/${token}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courierName: finalCourier,
          trackingNumber: trackingNumber.trim(),
        }),
      })

      const result = await res.json()
      if (!res.ok) {
        throw new Error(result.message || 'Failed to confirm dispatch')
      }

      setSubmitSuccess(true)
      if (data) {
        setData({
          ...data,
          status: 'DISPATCHED',
          isDispatched: true,
          courierName: finalCourier,
          trackingNumber: trackingNumber.trim(),
          dispatchedAt: new Date().toISOString(),
        })
      }
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to confirm dispatch. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#D0DDD4] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#2A2720] border-t-[#D5E24A] rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#263431] font-medium font-michroma text-sm">Verifying dispatch credentials...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#D0DDD4] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-[#A3B197]/50 p-8 text-center">
          <div className="w-12 h-12 bg-[#D94B45]/10 text-[#D94B45] rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className={`text-xl font-bold text-[#2A2720] mb-2 ${microgrammaBold.className}`}>Dispatch Link Unavailable</h2>
          <p className="text-[#263431] text-sm mb-6">{error || 'This link may have expired or is invalid.'}</p>
          <p className="text-xs text-[#52615B]">If you believe this is an error, please contact OBPARK INC support.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#D0DDD4] py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-3xl mx-auto">
        {/* Top Header */}
        <div className="bg-[#101817] text-white rounded-t-2xl p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-sm border border-[#101817]">
          <div className="flex items-center gap-4">
            <div className="h-9 w-48 relative">
              <Image
                src="/obpark-white-logo.png"
                alt="OBPARK INC Logo"
                fill
                className="object-contain object-left"
                priority
                unoptimized
              />
            </div>
            <div className="h-6 w-px bg-white/20 hidden sm:block" />
            <div>
              <span className="text-xs bg-[#D5E24A] text-[#2A2720] font-michroma font-bold px-2.5 py-0.5 rounded-full inline-block">
                FULFILLMENT
              </span>
              <p className="text-[11px] text-[#D0DDD4] mt-0.5 font-sans">Merchant Dispatch Portal</p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span className="text-[11px] text-[#839D92] uppercase tracking-wider block font-michroma">Order Reference</span>
            <span className={`text-lg font-bold text-white tracking-wide ${microgrammaBold.className}`}>{data.orderNumber}</span>
          </div>
        </div>

        {/* Vendor & Status Bar */}
        <div className="bg-white border-x border-b border-[#A3B197]/50 p-4 px-6 flex flex-wrap justify-between items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2A2720]" />
            <span className="text-[#52615B]">Fulfilled By:</span>
            <strong className="text-[#263431] font-michroma text-xs">{data.vendorName}</strong>
          </div>

          <div>
            {data.isDispatched ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#23865A]/12 text-[#23865A] border border-[#23865A]/30">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#23865A]" /> Dispatched
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E99A35]/12 text-[#B57018] border border-[#E99A35]/35">
                <Clock className="w-3.5 h-3.5 text-[#8F5306]" /> Awaiting Dispatch
              </span>
            )}
          </div>
        </div>

        {/* Main Content Body */}
        <div className="bg-white border-x border-b border-[#A3B197]/50 p-6 sm:p-8 space-y-8 rounded-b-2xl shadow-sm">
          {/* Customer Destination Card */}
          <div>
            <h3 className={`text-xs font-bold text-[#2A2720] uppercase tracking-wider flex items-center gap-2 mb-3 ${microgrammaBold.className}`}>
              <MapPin className="w-4 h-4 text-[#2A2720]" />
              Shipping Destination (Consignee)
            </h3>
            <div className="bg-[#EAF2EF] border border-[#A3B197]/50 rounded-xl p-5">
              <p className="text-base font-bold text-[#263431] font-michroma">{data.customer.name}</p>
              <p className="text-sm text-[#263431]/85 flex items-center gap-1.5 mt-1 font-medium">
                <Phone className="w-3.5 h-3.5 text-[#2A2720]" /> {data.customer.phone}
              </p>
              <p className="text-sm text-[#263431] mt-2 leading-relaxed">
                {data.customer.streetAddress}
                <br />
                {data.customer.city}, {data.customer.state} - <strong className="text-[#2A2720]">{data.customer.postalCode}</strong>
              </p>
            </div>
          </div>

          {/* Items Manifest */}
          <div>
            <h3 className={`text-xs font-bold text-[#2A2720] uppercase tracking-wider flex items-center gap-2 mb-3 ${microgrammaBold.className}`}>
              <Package className="w-4 h-4 text-[#2A2720]" />
              Items to Pack
            </h3>
            <div className="border border-[#A3B197]/55 rounded-xl overflow-x-auto">
              <table className="min-w-full divide-y divide-[#A3B197]/40 text-sm">
                <thead className="bg-[#EAF2EF] text-[#1E2B28] text-xs font-semibold uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-3 text-left">Product</th>
                    <th className="px-4 py-3 text-left">SKU</th>
                    <th className="px-4 py-3 text-center">Qty</th>
                    <th className="px-4 py-3 text-right">Unit Price</th>
                    <th className="px-4 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#A3B197]/30 text-[#263431]">
                  {data.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-[#EAF2EF]/40 transition-colors">
                      <td className="px-4 py-3 font-medium text-[#263431]">
                        {item.name}
                        {item.variant && (
                          <span className="block text-xs text-[#52615B] font-normal">
                            Variant: {item.variant}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[#52615B] font-mono text-xs">{item.sku || '—'}</td>
                      <td className="px-4 py-3 text-center font-bold text-[#2A2720]">{item.quantity}</td>
                      <td className="px-4 py-3 text-right">₹{Number(item.unitPrice).toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-medium text-[#263431]">
                        ₹{Number(item.totalPrice).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Dispatch Submission Card */}
          {submitSuccess || data.isDispatched ? (
            <div className="bg-[#EAF2EF] border border-[#23865A]/30 rounded-2xl p-6 text-center">
              <div className="w-12 h-12 bg-white text-[#23865A] rounded-full flex items-center justify-center mx-auto mb-3 shadow-xs border border-[#23865A]/30">
                <CheckCircle2 className="w-6 h-6 text-[#23865A]" />
              </div>
              <h4 className={`text-lg font-bold text-[#263431] mb-1 ${microgrammaBold.className}`}>Shipment Confirmed as Dispatched</h4>
              <p className="text-sm text-[#52615B] mb-4">
                Thank you! The customer has been notified with the tracking details below.
              </p>
              <div className="bg-white border border-[#A3B197]/50 rounded-xl p-4 max-w-sm mx-auto text-left text-sm shadow-xs">
                <p className="text-[#52615B] text-xs uppercase font-michroma">Courier Partner:</p>
                <p className="font-bold text-[#263431] mb-2">{data.courierName}</p>
                <p className="text-[#52615B] text-xs uppercase font-michroma">AWB / Tracking Number:</p>
                <p className="font-mono font-bold text-[#23865A] text-base">{data.trackingNumber}</p>
              </div>
            </div>
          ) : (
            <div className="bg-[#EAF2EF]/70 border border-[#A3B197]/50 rounded-2xl p-6">
              <h4 className={`text-sm font-bold text-[#2A2720] flex items-center gap-2 mb-1 uppercase tracking-wide ${microgrammaBold.className}`}>
                <Truck className="w-5 h-5 text-[#2A2720]" />
                Record Dispatch &amp; Tracking
              </h4>
              <p className="text-xs text-[#52615B] mb-5">
                Once the parcel is picked up by your courier, select the partner and enter the AWB tracking number.
              </p>

              <form onSubmit={handleConfirmDispatch} className="space-y-4">
                {submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[#D94B45]/35 bg-[#D94B45]/10 px-4 py-3 text-sm font-medium text-[#B02E29]"
                  >
                    <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-[#D94B45]" />
                    <span>{submitError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] font-semibold text-[#1E2B28] mb-1.5">
                      Courier Partner <span className="text-[#D94B45]">*</span>
                    </label>
                    <select
                      value={courierName}
                      onChange={(e) => setCourierName(e.target.value)}
                      className="w-full h-11 bg-white border border-[#A3B197] rounded-xl px-3.5 text-sm text-[#1E2B28] focus:outline-none focus:ring-2 focus:ring-[#D5E24A]/55 focus:border-[#2A2720]"
                    >
                      {COURIER_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  {courierName === 'Other' && (
                    <div>
                      <label className="block text-[13px] font-semibold text-[#1E2B28] mb-1.5">
                        Specify Courier Name <span className="text-[#D94B45]">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Local Fast Cargo"
                        value={customCourier}
                        onChange={(e) => setCustomCourier(e.target.value)}
                        className="w-full h-11 bg-white border border-[#A3B197] rounded-xl px-3.5 text-sm text-[#1E2B28] focus:outline-none focus:ring-2 focus:ring-[#D5E24A]/55 focus:border-[#2A2720]"
                        required
                      />
                    </div>
                  )}

                  <div className={courierName === 'Other' ? 'sm:col-span-2' : ''}>
                    <label className="block text-[13px] font-semibold text-[#1E2B28] mb-1.5">
                      AWB / Tracking Docket Number <span className="text-[#D94B45]">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. DEL789123456"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      className="w-full h-11 bg-white border border-[#A3B197] rounded-xl px-3.5 font-mono text-sm text-[#1E2B28] tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-[#D5E24A]/55 focus:border-[#2A2720]"
                      required
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto h-11 bg-[#101817] hover:bg-[#1E2B28] text-[#D5E24A] border border-[#2A2720] text-sm font-bold px-7 rounded-xl transition-[background-color,transform] active:scale-[0.985] shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting ? 'Confirming Dispatch...' : 'Confirm Shipment & Update Tracking'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Brand Footer */}
        <div className="text-center mt-6 text-xs text-[#52615B] font-medium">
          OBPARK INC Central &bull; Automated Merchant Operations
        </div>
      </div>
    </div>
  )
}
