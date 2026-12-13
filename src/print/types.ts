/**
 * Structural types for the print module.
 *
 * These intentionally mirror the shared contract types (Order, Kot, Shift,
 * DemoData) without importing them. That keeps the print layer compiling even
 * while other agents are still landing their files, and every real domain
 * object from src/lib/types is structurally assignable to these shapes.
 */

export type PrintSize = '80mm' | 'A4'

export type PrintOrderType = 'dine-in' | 'takeaway' | 'delivery'

export type PrintOrderStatus = 'open' | 'paid' | 'voided'

export interface PrintLine {
  id?: string
  itemId?: string
  name: string
  qty: number
  price: number
  cost?: number
  note?: string
  kotNo?: number
}

export interface PrintPayment {
  method: string
  amount: number
  tendered?: number
  change?: number
}

export interface PrintKotLine {
  name: string
  qty: number
  note?: string
}

export interface PrintKot {
  no: number
  createdAt: string
  lines: PrintKotLine[]
  status?: 'pending' | 'ready'
}

export interface PrintCustomer {
  name: string
  phone?: string
  address?: string
}

export interface PrintOrder {
  id?: string
  orderNo: string
  createdAt: string
  type: PrintOrderType
  tableId?: string
  guests?: number
  customer?: PrintCustomer
  riderId?: string
  deliveryCharge?: number
  cashierId?: string
  shiftId?: string
  lines: PrintLine[]
  discount: number
  subtotal: number
  total: number
  status?: PrintOrderStatus
  payments?: PrintPayment[]
  kots?: PrintKot[]
}

export interface PrintShift {
  id?: string
  cashierId?: string
  openedAt: string
  closedAt?: string
  openingCash: number
  closingCash?: number
  expectedCash?: number
  status?: 'open' | 'closed'
}

export interface PrintSettings {
  storeName?: string
  storeNameUr?: string
  tagline?: string
  address?: string
  receiptFooter?: string
  taxRate?: number
  deliveryCharge?: number
}

export interface PrintUser {
  id: string
  name: string
}

export interface PrintTable {
  id: string
  name: string
  area?: string
}

export interface PrintRider {
  id: string
  name: string
}

export interface PrintVoid {
  id?: string
  orderNo?: string
  amount: number
  createdAt?: string
}

export interface PrintDrawerEvent {
  id?: string
  createdAt?: string
  reason?: string
}

/** The slice of DemoData that printed documents need. */
export interface PrintData {
  settings?: PrintSettings
  users?: PrintUser[]
  tables?: PrintTable[]
  riders?: PrintRider[]
  orders?: PrintOrder[]
  voids?: PrintVoid[]
  drawerEvents?: PrintDrawerEvent[]
}

export interface ShiftSummary {
  orders: number
  gross: number
  discounts: number
  netSales: number
  delivery: number
  tax: number
  cash: number
  card: number
  easypaisa: number
  jazzcash: number
  collected: number
  voids: number
  drawerOpens: number
  openingCash: number
  expectedCash: number
  closingCash?: number
  difference?: number
}
