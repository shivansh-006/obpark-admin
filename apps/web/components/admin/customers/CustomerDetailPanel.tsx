// apps/web/components/admin/customers/CustomerDetailPanel.tsx
'use client'

import { useState } from 'react'
import { Copy, MapPin, Phone, Mail, Check, User, ShoppingBag, CreditCard, X } from 'lucide-react'
import type { Customer } from './types'
import { CustomerAvatar } from './CustomerAvatar'
import { microgrammaBold } from '@/lib/fonts'

interface CustomerDetailPanelProps {
  customer: Customer | null
  onClose?: () => void
}

export function CustomerDetailPanel({ customer, onClose }: CustomerDetailPanelProps) {
  const [copied, setCopied] = useState(false)

  const copyEmail = () => {
    if (!customer?.email || customer.email === '—') return
    navigator.clipboard.writeText(customer.email)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/85 ring-1 ring-[#101817]/[0.06] rounded-2xl p-6 shadow-xs">
      {!customer ? (
        <div className="text-center py-16">
          <div className="w-12 h-12 rounded-full bg-[#EAF2EF] border border-[#A3B197]/50 flex items-center justify-center mx-auto text-[#52615B] mb-2">
            <User className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-[#263431]">No customer selected</p>
          <p className="text-xs text-[#52615B] mt-1">Click any customer row to view their full profile & spend</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Profile Header */}
          <div className="flex items-start justify-between pb-4 border-b border-[#A3B197]/40 gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <CustomerAvatar
                src={customer.avatar}
                name={customer.name}
                size="lg"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className={`${microgrammaBold.className} font-bold text-[#2A2720] truncate text-base`}>{customer.name}</h3>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      customer.status === 'VIP'
                        ? 'bg-[#E99A35]/15 text-[#8F5306] border border-[#E99A35]/30'
                        : customer.status === 'Active'
                        ? 'bg-[#23865A]/12 text-[#23865A] border border-[#23865A]/30'
                        : 'bg-[#EAF2EF] text-[#52615B]'
                    }`}
                  >
                    {customer.status}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                  {customer.isWebCustomer && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-[#114F4D]/10 text-[#114F4D] border border-[#114F4D]/25">
                      Web Customer
                    </span>
                  )}
                  {customer.isAppCustomer && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-[#23865A]/12 text-[#1B6A47] border border-[#23865A]/25">
                      App Customer
                    </span>
                  )}
                  {customer.role && customer.role !== 'CUSTOMER' && (
                    <span className="text-[11px] px-2 py-0.5 rounded-full font-medium bg-[#E99A35]/12 text-[#8F5306] border border-[#E99A35]/30">
                      {customer.role}
                    </span>
                  )}
                  {customer.signupSource && (
                    <span className="text-[11px] text-[#52615B]">
                      Joined via {customer.signupSource}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#52615B] mt-1">
                  <span className="truncate">{customer.email || 'No email registered'}</span>
                  {customer.email && customer.email !== '—' && (
                    <button
                      onClick={copyEmail}
                      aria-label="Copy email"
                      className="shrink-0 text-[#52615B] hover:text-[#2A2720] p-0.5"
                      title="Copy email"
                    >
                      {copied ? <Check className="h-3 w-3 text-[#23865A]" /> : <Copy className="h-3 w-3" />}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close detail panel"
                className="text-[#52615B] hover:text-[#2A2720] p-1.5 rounded-lg hover:bg-[#EAF2EF] transition-colors shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#EAF2EF]/70 border border-[#A3B197]/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-xs text-[#52615B] mb-1">
                <ShoppingBag className="h-3.5 w-3.5 text-[#2A2720]" />
                <span>Orders</span>
              </div>
              <p className="text-lg font-bold text-[#263431]">{customer.orderCount ?? 0}</p>
            </div>
            <div className="bg-[#EAF2EF]/70 border border-[#A3B197]/50 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-xs text-[#52615B] mb-1">
                <CreditCard className="h-3.5 w-3.5 text-[#23865A]" />
                <span>Total Spend</span>
              </div>
              <p className="text-lg font-bold text-[#23865A]">
                ₹{Number(customer.totalSpend ?? 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Contact Details */}
          <div>
                <h4 className="text-xs font-bold text-[#52615B] uppercase tracking-[0.06em] mb-2.5">
              Contact &amp; Location
            </h4>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5 text-sm text-[#263431]">
                <Phone className="h-4 w-4 text-[#52615B] shrink-0" />
                <span>{customer.phone || 'Phone not available'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[#263431]">
                <Mail className="h-4 w-4 text-[#52615B] shrink-0" />
                <span className="truncate">{customer.email || 'Email not available'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[#263431]">
                <MapPin className="h-4 w-4 text-[#52615B] shrink-0" />
                <span>{customer.city && customer.city !== '—' ? customer.city : 'City not specified'}</span>
              </div>
            </div>
          </div>

          {/* Saved Delivery Addresses */}
          <div>
            <h4 className="text-xs font-bold text-[#52615B] uppercase tracking-[0.06em] mb-2.5">
              Saved Addresses ({customer.addresses?.length || 0})
            </h4>
            {customer.addresses && customer.addresses.length > 0 ? (
              <div className="space-y-2">
                {customer.addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="p-2.5 rounded-lg border border-[#A3B197]/40 bg-[#EAF2EF]/40 text-xs text-[#263431] flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#2A2720] flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-[#D94B45]" />
                        {addr.label || addr.type || 'Address'}
                      </span>
                      {addr.isDefault && (
                        <span className="px-1.5 py-0.5 rounded bg-[#23865A]/15 text-[#23865A] text-xs font-semibold">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="text-[#263431]">
                      {addr.streetAddress}
                      {addr.apartmentSuite ? `, ${addr.apartmentSuite}` : ''}
                    </div>
                    <div className="text-[#52615B] text-[0.6875rem]">
                      {addr.city}, {addr.zipCode} • {addr.country}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#52615B] italic">No saved delivery addresses</p>
            )}
          </div>

          {/* Connected Badges */}
          <div>
            <p className="text-xs font-semibold text-[#52615B] uppercase tracking-wider mb-2">
              Authentication Badges
            </p>
            <div className="flex items-center gap-2">
              {['Phone Verified', 'Platform User'].map((label) => (
                <div
                  key={label}
                  className="px-2.5 py-1 rounded-md bg-[#EAF2EF] border border-[#A3B197]/40 text-[0.6875rem] font-medium text-[#263431]"
                >
                  {label}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
