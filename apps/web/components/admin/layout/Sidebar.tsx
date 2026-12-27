'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  Ticket,
  FolderTree,
  CreditCard,
  PlusCircle,
  PackageSearch,
  MessageSquareText,
  ShieldCheck,
  LogOut,
  TrendingUp,
  ChevronRight,
  Store,
  Truck,
  Wallet,
  RotateCcw,
  LifeBuoy,
  Inbox,
} from 'lucide-react'
import { useLogout } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/auth.store'
import Image from 'next/image'

const NAV_GROUPS = [
  {
    label: 'Main Menu',
    items: [
      { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
      { href: '/admin/orders', label: 'Order Management', icon: ShoppingCart },
      { href: '/admin/customers', label: 'Customers', icon: Users },
      { href: '/admin/coupons', label: 'Coupon Code', icon: Ticket },
      { href: '/admin/categories', label: 'Categories', icon: FolderTree },
      { href: '/admin/transactions', label: 'Transactions', icon: CreditCard },
      { href: '/admin/analytics', label: 'Analytics', icon: TrendingUp },
    ],
  },
  {
    label: 'Marketplace & Vendors',
    items: [
      { href: '/admin/vendors', label: 'Vendors', icon: Store },
      { href: '/admin/shipments', label: 'Shipments', icon: Truck },
      { href: '/admin/payouts', label: 'Vendor Payouts', icon: Wallet },
    ],
  },
  {
    label: 'Operations & Support',
    items: [
      { href: '/admin/returns', label: 'Returns & Claims', icon: RotateCcw },
      { href: '/admin/support', label: 'Support Desk', icon: LifeBuoy },
      { href: '/admin/inquiries', label: 'Inquiries & Partners', icon: Inbox },
    ],
  },
  {
    label: 'Product Catalog',
    items: [
      { href: '/admin/products/add', label: 'Add Products', icon: PlusCircle },
      // { href: '/admin/products/media', label: 'Product Media', icon: ImageIcon }, // Hidden for now: to be converted to Banners & Promotional Media
      { href: '/admin/products', label: 'Product List', icon: PackageSearch, exact: true },
      { href: '/admin/products/reviews', label: 'Product Reviews', icon: MessageSquareText },
    ],
  },
  {
    label: 'Administration',
    items: [
      { href: '/admin/adminrole', label: 'Admin Role', icon: ShieldCheck },
      // { href: '/admin/settings', label: 'Settings', icon: Settings }, // Hidden for now
    ],
  },
]

function formatRoleLabel(role?: string) {
  if (!role) return 'Super Admin'
  return role
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const logout = useLogout()
  const user = useAuthStore((state) => state.user)

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'A'
  const userDisplayName = user?.name || 'Administrator'
  const userRole = formatRoleLabel(user?.role)

  return (
    <div className="flex h-full w-full flex-col bg-white/64 backdrop-blur-2xl backdrop-saturate-150 border-r border-white/85 shadow-[4px_0_30px_-14px_rgba(16,24,23,0.16),inset_-1px_0_0_rgba(255,255,255,0.85)] select-none">
      {/* Brand Header */}
      <div className="px-4 h-16 border-b border-[#A3B197]/35 flex items-center justify-center shrink-0 bg-white/60">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="flex items-center justify-center group focus-visible:outline-none rounded-lg px-1 py-1"
        >
          <Image
            src="/obpark-logo-charcoal.png"
            alt="OBPARK INC"
            width={210}
            height={32}
            className="h-8 w-auto max-w-[196px] object-contain transition-transform duration-150 group-hover:scale-[1.02]"
            priority
            unoptimized
          />
        </Link>
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Primary navigation"
        className="flex-1 px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar"
      >
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-bold text-[#52615B] uppercase tracking-[0.08em]">
              {group.label}
            </p>

            <div className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon, exact }) => {
                const active = exact ? pathname === href : pathname.startsWith(href)
                return (
                  <Link
                    key={href}
                    href={href}
                    prefetch={false}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative flex items-center gap-3 px-3 py-2.25 rounded-xl text-[13.5px] font-medium transition-[background-color,color,box-shadow] duration-150 ${
                      active
                        ? 'bg-[#101817] text-white font-semibold shadow-[0_6px_16px_-10px_rgba(16,24,23,0.65)]'
                        : 'text-[#263431] hover:text-[#101817] hover:bg-[#EAF2EF]'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-[#D5E24A]"
                      />
                    )}
                    <Icon
                      className={`h-[17px] w-[17px] shrink-0 transition-colors duration-150 ${
                        active ? 'text-[#D5E24A]' : 'text-[#52615B] group-hover:text-[#101817]'
                      }`}
                    />
                    <span className="flex-1 truncate">{label}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Mini Profile & Logout Area */}
      <div className="p-3 border-t border-[#A3B197]/40 bg-[#F4F8F6] shrink-0 space-y-1.5">
        <Link
          href="/admin/adminrole"
          onClick={onNavigate}
          className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/75 border border-transparent hover:border-white/80 hover:shadow-xs transition-[background-color,border-color,box-shadow] duration-150 group"
        >
          <div className="w-9 h-9 rounded-full bg-[#101817] text-[#D5E24A] flex items-center justify-center font-bold text-sm shrink-0 ring-2 ring-[#D5E24A]/65">
            {userInitial}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13.5px] font-semibold text-[#1E2B28] truncate leading-tight">
              {userDisplayName}
            </p>
            <p className="text-xs text-[#52615B] font-medium truncate mt-0.5">{userRole}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-[#52615B] group-hover:text-[#1E2B28] transition-colors shrink-0" />
        </Link>

        <button
          type="button"
          onClick={() => logout()}
          className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-semibold text-[#44534D] hover:text-[#B02E29] hover:bg-[#D94B45]/10 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )
}
