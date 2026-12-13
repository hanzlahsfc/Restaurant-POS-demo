/**
 * Shell state adapter — the single seam between the app shell and the store.
 * Uses the real zustand store (src/lib/store) with defensive fallbacks so the
 * shell never crashes on a cold or partially hydrated localStorage.
 */
import { useStore } from '../../lib/store'
import type { Role, Settings, Shift, User } from '../../lib/types'

export type Theme = 'dark' | 'light'
export type Language = 'en' | 'ur'

export const FALLBACK_SETTINGS: Settings = {
  storeName: 'New Punjab Tikka Shop',
  storeNameUr: 'نیو پنجاب تکہ شاپ',
  tagline: 'جو نام ہے اعتماد کا',
  address: 'Lahore',
  receiptFooter: 'Thank you — please visit again',
  taxRate: 0,
  deliveryCharge: 150,
  theme: 'dark',
  language: 'en',
}

export const FALLBACK_USERS: Record<Role, User> = {
  owner: { id: 'u-owner', name: 'Imran Qureshi', role: 'owner', pin: '1234' },
  cashier: { id: 'u-ali', name: 'Ali Raza', role: 'cashier', pin: '1111' },
}

export interface ShellSnapshot {
  role: Role
  userId: string
  userName: string
  settings: Settings
  openShift: Shift | null
  shiftCashierName: string | null
}

export interface ShellActions {
  switchRole: (role: Role) => void
  updateSettings: (patch: Partial<Settings>) => void
  resetDemo: () => void
}

export type ShellState = ShellSnapshot & ShellActions

export function useShell(): ShellState {
  const session = useStore((state) => state.session)
  const users = useStore((state) => state.users)
  const settings = useStore((state) => state.settings)
  const shifts = useStore((state) => state.shifts)
  const switchRole = useStore((state) => state.switchRole)
  const updateSettings = useStore((state) => state.updateSettings)
  const resetDemo = useStore((state) => state.resetDemo)

  const role: Role = session?.role === 'cashier' ? 'cashier' : 'owner'
  const fallbackUser = FALLBACK_USERS[role]
  const userList = Array.isArray(users) && users.length > 0 ? users : Object.values(FALLBACK_USERS)
  const userId = session?.userId || fallbackUser.id
  const user = userList.find((candidate) => candidate.id === userId) ?? fallbackUser

  const openShift =
    (Array.isArray(shifts) ? shifts : [])
      .filter((shift) => shift.status === 'open')
      .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime())[0] ?? null

  const shiftCashier = openShift
    ? userList.find((candidate) => candidate.id === openShift.cashierId)?.name ?? null
    : null

  return {
    role,
    userId: user.id,
    userName: user.name,
    settings: { ...FALLBACK_SETTINGS, ...(settings ?? {}) },
    openShift,
    shiftCashierName: shiftCashier,
    switchRole,
    updateSettings,
    resetDemo,
  }
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('') || 'NP'
}

export function formatRs(value: number): string {
  return `Rs ${Number(value || 0).toLocaleString('en-PK')}`
}

export const URDU_FONT = '"Noto Nastaliq Urdu", "Jameel Noori Nastaleeq", "Noto Naskh Arabic", serif'
