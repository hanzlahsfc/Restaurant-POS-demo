import type { LucideIcon } from 'lucide-react'
import {
  Armchair,
  BarChart3,
  Bike,
  ChefHat,
  FileText,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Users,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react'

export type NavGroupId = 'operations' | 'management' | 'system'

export interface NavItem {
  to: string
  label: string
  labelUr: string
  icon: LucideIcon
  group: NavGroupId
  /** Short label used in the mobile tab bar. */
  short?: string
  shortUr?: string
}

export const NAV_GROUPS: { id: NavGroupId; label: string; labelUr: string }[] = [
  { id: 'operations', label: 'Operations', labelUr: 'آپریشنز' },
  { id: 'management', label: 'Management', labelUr: 'مینجمنٹ' },
  { id: 'system', label: 'System', labelUr: 'سسٹم' },
]

export const OWNER_NAV: NavItem[] = [
  {
    to: '/dashboard',
    label: 'Dashboard',
    labelUr: 'ڈیش بورڈ',
    short: 'Home',
    shortUr: 'ہوم',
    icon: LayoutDashboard,
    group: 'operations',
  },
  {
    to: '/pos',
    label: 'POS',
    labelUr: 'کاؤنٹر',
    short: 'POS',
    shortUr: 'کاؤنٹر',
    icon: ShoppingCart,
    group: 'operations',
  },
  {
    to: '/tables',
    label: 'Tables',
    labelUr: 'ٹیبلز',
    short: 'Tables',
    shortUr: 'ٹیبلز',
    icon: Armchair,
    group: 'operations',
  },
  {
    to: '/delivery',
    label: 'Delivery',
    labelUr: 'ڈیلیوری',
    short: 'Delivery',
    shortUr: 'ڈیلیوری',
    icon: Bike,
    group: 'operations',
  },
  {
    to: '/kitchen',
    label: 'Kitchen',
    labelUr: 'کچن',
    short: 'Kitchen',
    shortUr: 'کچن',
    icon: ChefHat,
    group: 'operations',
  },
  {
    to: '/orders',
    label: 'Orders',
    labelUr: 'آرڈرز',
    short: 'Orders',
    shortUr: 'آرڈرز',
    icon: ReceiptText,
    group: 'operations',
  },
  {
    to: '/menu',
    label: 'Menu',
    labelUr: 'مینو',
    icon: UtensilsCrossed,
    group: 'management',
  },
  {
    to: '/analytics',
    label: 'Analytics',
    labelUr: 'تجزیات',
    icon: BarChart3,
    group: 'management',
  },
  {
    to: '/inventory',
    label: 'Stock',
    labelUr: 'اسٹاک',
    icon: Package,
    group: 'management',
  },
  {
    to: '/reports',
    label: 'Reports',
    labelUr: 'رپورٹس',
    icon: FileText,
    group: 'management',
  },
  {
    to: '/customers',
    label: 'Customers',
    labelUr: 'گاہک',
    icon: Users,
    group: 'management',
  },
  {
    to: '/shift',
    label: 'Shift',
    labelUr: 'شفٹ',
    short: 'Shift',
    shortUr: 'شفٹ',
    icon: Wallet,
    group: 'system',
  },
  {
    to: '/settings',
    label: 'Settings',
    labelUr: 'سیٹنگز',
    icon: Settings,
    group: 'system',
  },
]

const CASHIER_ROUTES = new Set(['/pos', '/tables', '/delivery', '/kitchen', '/orders', '/shift'])

export function navForRole(role: 'owner' | 'cashier'): NavItem[] {
  if (role === 'owner') return OWNER_NAV
  return OWNER_NAV.filter((item) => CASHIER_ROUTES.has(item.to))
}

/** Five key destinations for the phone tab bar (plus the "More" sheet). */
const MOBILE_OWNER = ['/dashboard', '/pos', '/tables', '/delivery', '/orders']
const MOBILE_CASHIER = ['/pos', '/tables', '/delivery', '/kitchen', '/orders']

export function mobileNavForRole(role: 'owner' | 'cashier'): NavItem[] {
  const keys = role === 'owner' ? MOBILE_OWNER : MOBILE_CASHIER
  return keys
    .map((to) => OWNER_NAV.find((item) => item.to === to))
    .filter((item): item is NavItem => Boolean(item))
}

export function isNavActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function labelFor(item: NavItem, language: 'en' | 'ur'): string {
  return language === 'ur' ? item.labelUr : item.label
}

export function shortLabelFor(item: NavItem, language: 'en' | 'ur'): string {
  if (language === 'ur') return item.shortUr ?? item.labelUr
  return item.short ?? item.label
}
