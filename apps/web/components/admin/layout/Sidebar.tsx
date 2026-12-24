'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, ShoppingCart, Users, Ticket, FolderTree,
  CreditCard, PlusCircle, ImageIcon, PackageSearch,
  MessageSquareText, ShieldCheck, Settings, LogOut, TrendingUp,
  Sparkles, ChevronRight, Store, Truck, Wallet, RotateCcw, LifeBuoy, Layers,
} from 'lucide-react'
import { useLogout } from '@/hooks/useAuth'
import { useAuthStore } from '@/store/auth.store'
import { microgrammaBold } from '@/lib/fonts'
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
      { href: '/admin/queues', label: 'Event Queues', icon: Layers },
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

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const logout = useLogout()
  const user = useAuthStore((state) => state.user)

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'A'
  const userDisplayName = user?.name || 'Administrator'
  const userRole = user?.role
    ? user.role
        .toLowerCase()
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    : 'Admin'

  return (
    <div className="flex h-full w-full flex-col bg-white border-r border-[#A3B197]/45 shadow-[1px_0_12px_rgba(16,24,23,0.03)] select-none">
      {/* Brand Header */}
      <div className="px-4 py-3.5 border-b border-[#A3B197]/30 flex items-center justify-center shrink-0 bg-white">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="flex items-center justify-center group focus:outline-none"
        >
          <div className="flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.02]">
            <Image
              src="/obpark-logo-charcoal.png"
              alt="OBPARK INC — The Future of Spatial Computing"
              width={210}
              height={32}
              className="h-8 w-auto max-w-[200px] object-contain"
              priority
              unoptimized
            />
          </div>
        </Link>
      </div>

      {/* Navigation Groups - scrollable with slim custom scrollbar */}
      <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto custom-scrollbar">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <div className="px-3 pb-1 flex items-center justify-between">
              <p
                className={`text-xs font-bold text-[#78857F] uppercase tracking-wider ${microgrammaBold.className}`}
              >
                {group.label}
              </p>
            </div>

            <div className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon, exact }) => {
                const active = exact ? pathname === href : pathname.startsWith(href)
                return (
                  <Link
                    key={href}
                    href={href}
                    prefetch={false}
                    onClick={onNavigate}
                    className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${active
                      ? 'bg-[#101817] text-white shadow-sm shadow-[#101817]/15'
                      : 'text-[#263431] hover:text-[#2A2720] hover:bg-[#EAF2EF]'
                      }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${active ? 'text-[#D5E24A]' : 'text-[#78857F] group-hover:text-[#2A2720]'
                        }`}
                    />
                    <span className="flex-1 truncate tracking-tight">{label}</span>

                    {active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#D5E24A] shadow-[0_0_8px_#D5E24A]" />
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User Mini Profile & Logout Area */}
      <div className="p-3 border-t border-[#A3B197]/30 bg-[#EAF2EF]/60 shrink-0 space-y-2">
        <Link
          href="/admin/adminrole"
          onClick={onNavigate}
          className="flex items-center gap-3 p-2 rounded-xl hover:bg-white hover:shadow-xs border border-transparent hover:border-[#A3B197]/40 transition-all duration-200 group"
        >
          <div className="w-9 h-9 rounded-full bg-[#2A2720] text-[#D5E24A] flex items-center justify-center font-bold text-sm shadow-xs shrink-0 ring-2 ring-[#D5E24A]/60">
            {userInitial}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#263431] truncate group-hover:text-[#2A2720] transition-colors">
              {userDisplayName}
            </p>
            <p className="text-xs text-[#78857F] font-medium truncate">{userRole}</p>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-[#78857F] group-hover:text-[#263431] transition-colors shrink-0" />
        </Link>

        <button
          onClick={() => logout()}
          className="flex w-full items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-[#263431] hover:text-[#D94B45] hover:bg-[#D94B45]/10 transition-all duration-200"
        >
          <LogOut className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )
}
