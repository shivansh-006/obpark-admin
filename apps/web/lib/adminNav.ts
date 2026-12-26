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
  TrendingUp,
  Store,
  Truck,
  Wallet,
  RotateCcw,
  LifeBuoy,
} from 'lucide-react'

export const ADMIN_NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/admin/orders', label: 'Order Management', icon: ShoppingCart },
  { href: '/admin/vendors', label: 'Vendors', icon: Store },
  { href: '/admin/shipments', label: 'Shipments', icon: Truck },
  { href: '/admin/payouts', label: 'Vendor Payouts', icon: Wallet },
  { href: '/admin/returns', label: 'Returns & Claims', icon: RotateCcw },
  { href: '/admin/support', label: 'Support Desk', icon: LifeBuoy },
  { href: '/admin/customers', label: 'Customers', icon: Users },
  { href: '/admin/coupons', label: 'Coupon Code', icon: Ticket },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/transactions', label: 'Transaction', icon: CreditCard },
  { href: '/admin/analytics', label: 'Analytics', icon: TrendingUp },
  { href: '/admin/products/add', label: 'Add Products', icon: PlusCircle },
  // { href: '/admin/products/media', label: 'Product Media', icon: ImageIcon }, // Hidden for now
  { href: '/admin/products', label: 'Product List', icon: PackageSearch, exact: true },
  { href: '/admin/products/reviews', label: 'Product Reviews', icon: MessageSquareText },
  { href: '/admin/adminrole', label: 'Admin Role', icon: ShieldCheck },
  // { href: '/admin/settings', label: 'Settings', icon: Settings }, // Hidden for now
]
