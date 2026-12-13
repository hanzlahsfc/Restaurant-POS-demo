export type Role = 'owner' | 'cashier';
export type CategoryId = 'fry' | 'bbq' | 'karahi' | 'tandoor';
export interface Category { id: CategoryId; name: string; nameUr: string; color: string }
export interface MenuItem { id: string; name: string; nameUr?: string; categoryId: CategoryId; price: number; cost: number; active: boolean; recipe: { stockId: string; qty: number }[] }
export interface StockItem { id: string; name: string; unit: 'kg' | 'ltr' | 'pcs' | 'pack'; qty: number; lowThreshold: number; costPerUnit: number; supplier?: string }
export type TableArea = 'Main Hall' | 'Family Hall' | 'Outdoor';
export interface DiningTable { id: string; name: string; area: TableArea; seats: number }
export interface Rider { id: string; name: string; phone: string; active: boolean }
export interface User { id: string; name: string; role: Role; pin: string }
export type OrderType = 'dine-in' | 'takeaway' | 'delivery';
export type PaymentMethod = 'cash' | 'card' | 'easypaisa' | 'jazzcash';
export interface OrderLine { id: string; itemId: string; name: string; qty: number; price: number; cost: number; note?: string; kotNo?: number }
export interface Payment { method: PaymentMethod; amount: number; tendered?: number; change?: number }
export interface Kot { no: number; createdAt: string; lines: { name: string; qty: number; note?: string }[]; status: 'pending' | 'ready' }
export type DeliveryStatus = 'preparing' | 'out' | 'delivered';
export interface Customer { name: string; phone: string; address?: string }
export interface Order { id: string; orderNo: string; createdAt: string; updatedAt: string; paidAt?: string; type: OrderType; tableId?: string; guests?: number; customer?: Customer; riderId?: string; deliveryStatus?: DeliveryStatus; deliveryCharge: number; cashierId: string; shiftId?: string; lines: OrderLine[]; discount: number; subtotal: number; total: number; status: 'open' | 'paid' | 'voided'; payments: Payment[]; kots: Kot[] }
export interface VoidEntry { id: string; orderId: string; orderNo: string; createdAt: string; requestedBy: string; approvedBy: string; reason: string; amount: number }
export interface DrawerEvent { id: string; createdAt: string; userId: string; shiftId?: string; reason: 'sale' | 'manual' | 'shift-open' | 'shift-close'; orderId?: string; note?: string }
export interface Shift { id: string; cashierId: string; openedAt: string; closedAt?: string; openingCash: number; closingCash?: number; expectedCash?: number; status: 'open' | 'closed' }
export interface StockMovement { id: string; createdAt: string; stockId: string; qty: number; type: 'sale' | 'restock' | 'adjust' | 'void-return' | 'wastage'; refId?: string; note?: string }
export interface Settings { storeName: string; storeNameUr: string; tagline: string; address: string; receiptFooter: string; taxRate: number; deliveryCharge: number; theme: 'dark' | 'light'; language: 'en' | 'ur' }
export interface AuditLog { id: string; createdAt: string; userId: string; action: string; details: string }
export interface DemoData { categories: Category[]; menu: MenuItem[]; stock: StockItem[]; tables: DiningTable[]; riders: Rider[]; users: User[]; orders: Order[]; voids: VoidEntry[]; drawerEvents: DrawerEvent[]; shifts: Shift[]; stockMovements: StockMovement[]; settings: Settings; auditLog: AuditLog[] }
