/**
 * TikkaPOS — deterministic demo seed (Agent 9).
 *
 * buildSeed(now) creates ~45 days of realistic BBQ / karahi restaurant
 * history: paid orders, open table & delivery orders with KOTs, shifts,
 * drawer events, voids, raw-stock movements and settings.
 *
 * Everything is generated from a fixed-seed mulberry32 PRNG, so a reset
 * reproduces the same dataset (shifted to the current date).
 */

import type {
  AuditLog,
  Category,
  CategoryId,
  Customer,
  DemoData,
  DiningTable,
  DrawerEvent,
  Kot,
  MenuItem,
  Order,
  OrderLine,
  OrderType,
  Payment,
  PaymentMethod,
  Rider,
  Settings,
  Shift,
  StockItem,
  StockMovement,
  User,
  VoidEntry,
} from './types'

export const SEED_VERSION = 2
export const DEMO_OWNER_PIN = '1234'

const HISTORY_DAYS = 45

/* ------------------------------------------------------------------ */
/* Deterministic RNG                                                   */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return function next(): number {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let rand: () => number = mulberry32(0x7a11a5)

function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)]
}

function chance(p: number): boolean {
  return rand() < p
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000
}

function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/* ------------------------------------------------------------------ */
/* Date helpers                                                        */
/* ------------------------------------------------------------------ */

function iso(d: Date): string {
  // Drop milliseconds — keeps timestamps valid ISO and the payload compact.
  return d.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

function startOfDay(d: Date): Date {
  const copy = new Date(d)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function addDays(d: Date, days: number): Date {
  const copy = new Date(d)
  copy.setDate(copy.getDate() + days)
  return copy
}

function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60_000)
}

function atTime(d: Date, hours: number, minutes = 0, seconds = 0): Date {
  const copy = new Date(d)
  copy.setHours(hours, minutes, seconds, 0)
  return copy
}

function dayKeyOf(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/* ------------------------------------------------------------------ */
/* Static catalogue                                                    */
/* ------------------------------------------------------------------ */

export const seedUsers: User[] = [
  { id: 'u-owner', name: 'Imran Qureshi', role: 'owner', pin: '1234' },
  { id: 'u-ali', name: 'Ali Raza', role: 'cashier', pin: '1111' },
  { id: 'u-sana', name: 'Sana Iqbal', role: 'cashier', pin: '2222' },
]

export const seedCategories: Category[] = [
  { id: 'fry', name: 'Fry', nameUr: 'فرائی', color: '#f97316' },
  { id: 'bbq', name: 'BBQ', nameUr: 'باربی کیو', color: '#ef4444' },
  { id: 'karahi', name: 'Karahi', nameUr: 'کڑاہی', color: '#f59e0b' },
  { id: 'tandoor', name: 'Tandoor', nameUr: 'تندوری', color: '#eab308' },
]

export const seedSettings: Settings = {
  storeName: 'New Punjab Tikka Shop',
  storeNameUr: 'نیو پنجاب تکہ شاپ',
  tagline: 'جو نام ہے اعتماد کا',
  address: 'Lahore',
  receiptFooter: 'Shukriya! Phir tashreef layein.',
  deliveryCharge: 150,
  taxRate: 0,
  theme: 'dark',
  language: 'en',
}

export const seedStock: StockItem[] = [
  { id: 'st-chicken', name: 'Chicken', unit: 'kg', qty: 0, lowThreshold: 30, costPerUnit: 620, supplier: 'Local Poultry' },
  { id: 'st-beef', name: 'Beef', unit: 'kg', qty: 0, lowThreshold: 15, costPerUnit: 1150, supplier: 'Local Butcher' },
  { id: 'st-fish', name: 'Fish', unit: 'kg', qty: 0, lowThreshold: 5, costPerUnit: 1400, supplier: 'Fish Market' },
  { id: 'st-flour', name: 'Flour / Atta', unit: 'kg', qty: 0, lowThreshold: 20, costPerUnit: 130, supplier: 'Flour Mill' },
  { id: 'st-maida', name: 'Maida', unit: 'kg', qty: 0, lowThreshold: 8, costPerUnit: 150, supplier: 'Flour Mill' },
  { id: 'st-oil', name: 'Cooking Oil', unit: 'ltr', qty: 0, lowThreshold: 10, costPerUnit: 540, supplier: 'Cash & Carry' },
  { id: 'st-ghee', name: 'Desi Ghee', unit: 'kg', qty: 0, lowThreshold: 4, costPerUnit: 2300, supplier: 'Dairy Supplier' },
  { id: 'st-yogurt', name: 'Yogurt', unit: 'kg', qty: 0, lowThreshold: 8, costPerUnit: 280, supplier: 'Dairy Supplier' },
  { id: 'st-cream', name: 'Cream', unit: 'ltr', qty: 0, lowThreshold: 3, costPerUnit: 750, supplier: 'Dairy Supplier' },
  { id: 'st-tomato', name: 'Tomatoes', unit: 'kg', qty: 0, lowThreshold: 10, costPerUnit: 130, supplier: 'Sabzi Mandi' },
  { id: 'st-onion', name: 'Onions', unit: 'kg', qty: 0, lowThreshold: 10, costPerUnit: 110, supplier: 'Sabzi Mandi' },
  { id: 'st-chilli', name: 'Green Chilli', unit: 'kg', qty: 0, lowThreshold: 3, costPerUnit: 220, supplier: 'Sabzi Mandi' },
  { id: 'st-ginger', name: 'Ginger Garlic Paste', unit: 'kg', qty: 0, lowThreshold: 4, costPerUnit: 650, supplier: 'Cash & Carry' },
  { id: 'st-spices', name: 'Spices Mix', unit: 'kg', qty: 0, lowThreshold: 3, costPerUnit: 950, supplier: 'Cash & Carry' },
  { id: 'st-charcoal', name: 'Charcoal', unit: 'kg', qty: 0, lowThreshold: 15, costPerUnit: 100, supplier: 'Coal Depot' },
  { id: 'st-coalbag', name: 'Coal-bags', unit: 'pack', qty: 0, lowThreshold: 4, costPerUnit: 380, supplier: 'Coal Depot' },
  { id: 'st-boxes', name: 'Disposable boxes', unit: 'pcs', qty: 0, lowThreshold: 50, costPerUnit: 20, supplier: 'Packaging House' },
]

export const seedTables: DiningTable[] = [
  { id: 't-1', name: 'T1', area: 'Main Hall', seats: 4 },
  { id: 't-2', name: 'T2', area: 'Main Hall', seats: 4 },
  { id: 't-3', name: 'T3', area: 'Main Hall', seats: 4 },
  { id: 't-4', name: 'T4', area: 'Main Hall', seats: 4 },
  { id: 't-5', name: 'T5', area: 'Main Hall', seats: 4 },
  { id: 't-6', name: 'T6', area: 'Main Hall', seats: 4 },
  { id: 't-7', name: 'T7', area: 'Main Hall', seats: 4 },
  { id: 't-8', name: 'T8', area: 'Main Hall', seats: 4 },
  { id: 'f-1', name: 'F1', area: 'Family Hall', seats: 6 },
  { id: 'f-2', name: 'F2', area: 'Family Hall', seats: 6 },
  { id: 'f-3', name: 'F3', area: 'Family Hall', seats: 8 },
  { id: 'f-4', name: 'F4', area: 'Family Hall', seats: 8 },
  { id: 'f-5', name: 'F5', area: 'Family Hall', seats: 6 },
  { id: 'f-6', name: 'F6', area: 'Family Hall', seats: 8 },
  { id: 'o-1', name: 'O1', area: 'Outdoor', seats: 4 },
  { id: 'o-2', name: 'O2', area: 'Outdoor', seats: 4 },
  { id: 'o-3', name: 'O3', area: 'Outdoor', seats: 6 },
  { id: 'o-4', name: 'O4', area: 'Outdoor', seats: 6 },
]

export const seedRiders: Rider[] = [
  { id: 'r-bilal', name: 'Bilal', phone: '0301-2345678', active: true },
  { id: 'r-usman', name: 'Usman', phone: '0322-3456789', active: true },
  { id: 'r-kashif', name: 'Kashif', phone: '0333-4567890', active: true },
  { id: 'r-waqas', name: 'Waqas', phone: '0345-5678901', active: true },
]

/* ------------------------------------------------------------------ */
/* Menu + recipes                                                      */
/* ------------------------------------------------------------------ */

type Recipe = { stockId: string; qty: number }

function rc(...parts: Array<Recipe | [string, number]>): Recipe[] {
  return parts.map((part) =>
    Array.isArray(part) ? { stockId: part[0], qty: part[1] } : { ...part },
  )
}

const chickenKarahiBase = rc(
  ['st-chicken', 0.7],
  ['st-tomato', 0.18],
  ['st-onion', 0.06],
  ['st-oil', 0.08],
  ['st-ginger', 0.02],
  ['st-spices', 0.012],
  ['st-chilli', 0.01],
)

const beefKarahiBase = rc(
  ['st-beef', 0.6],
  ['st-tomato', 0.18],
  ['st-onion', 0.06],
  ['st-oil', 0.1],
  ['st-ginger', 0.02],
  ['st-spices', 0.014],
  ['st-chilli', 0.01],
)

const bbqBase = rc(['st-charcoal', 0.06], ['st-spices', 0.006])
const seekhBase = rc(['st-charcoal', 0.02], ['st-spices', 0.004], ['st-onion', 0.01])

type MenuTuple = [string, string, string, CategoryId, number, number, Recipe[]]

const MENU_TUPLES: MenuTuple[] = [
  // Fry
  ['m-leg-fry', 'Leg Fry', 'لیگ فرائی', 'fry', 600, 360, rc(['st-chicken', 0.3], ['st-oil', 0.05], ['st-spices', 0.008], ['st-ginger', 0.01])],
  ['m-seena-fry', 'Seena Fry', 'سینہ فرائی', 'fry', 700, 420, rc(['st-chicken', 0.32], ['st-oil', 0.05], ['st-spices', 0.008])],
  ['m-chk-kabab-fry', 'Chicken Kabab Fry (2 seekh)', 'چکن کباب فرائی', 'fry', 600, 355, rc(['st-chicken', 0.14], ['st-oil', 0.03], ['st-spices', 0.005], ['st-onion', 0.01])],
  ['m-beef-kabab-fry', 'Beef Kabab Fry (2 seekh)', 'بیف کباب فرائی', 'fry', 600, 350, rc(['st-beef', 0.14], ['st-oil', 0.03], ['st-spices', 0.005], ['st-onion', 0.01])],
  ['m-tikka-fry', 'Tikka Fry (2 seekh)', 'تکہ فرائی', 'fry', 650, 385, rc(['st-chicken', 0.16], ['st-oil', 0.03], ['st-spices', 0.006])],
  ['m-malai-boti-fry', 'Malai Boti Fry (2 seekh)', 'ملائی بوٹی فرائی', 'fry', 850, 510, rc(['st-chicken', 0.18], ['st-cream', 0.02], ['st-oil', 0.03], ['st-spices', 0.006])],
  ['m-jalfrezi', 'Jalfrezi', 'جلفریزی', 'fry', 900, 540, rc(['st-chicken', 0.18], ['st-tomato', 0.08], ['st-onion', 0.06], ['st-oil', 0.04], ['st-spices', 0.008])],
  ['m-fish-fry', 'Fish Fry', 'فش فرائی', 'fry', 1400, 840, rc(['st-fish', 0.3], ['st-oil', 0.05], ['st-spices', 0.006])],
  ['m-raita', 'Raita', 'رائتہ', 'fry', 20, 12, rc(['st-yogurt', 0.12])],
  ['m-salad', 'Salad', 'سلاد', 'fry', 10, 6, rc(['st-tomato', 0.05], ['st-onion', 0.03], ['st-chilli', 0.005])],

  // BBQ
  ['m-leg-piece', 'Leg Piece', 'لیگ پیس', 'bbq', 350, 200, rc(['st-chicken', 0.3], ...bbqBase)],
  ['m-seena-piece', 'Seena Piece', 'سینہ پیس', 'bbq', 400, 230, rc(['st-chicken', 0.3], ...bbqBase)],
  ['m-chicken-kabab', 'Chicken Kabab', 'چکن کباب', 'bbq', 170, 100, rc(['st-chicken', 0.08], ...seekhBase)],
  ['m-beef-kabab', 'Beef Kabab', 'بیف کباب', 'bbq', 170, 100, rc(['st-beef', 0.08], ...seekhBase)],
  ['m-tikka-boti', 'Tikka Boti', 'تکہ بوٹی', 'bbq', 180, 105, rc(['st-chicken', 0.09], ...seekhBase)],
  ['m-green-boti', 'Green Boti', 'گرین بوٹی', 'bbq', 230, 135, rc(['st-chicken', 0.09], ['st-chilli', 0.006], ...seekhBase)],
  ['m-malai-boti', 'Malai Boti', 'ملائی بوٹی', 'bbq', 250, 150, rc(['st-chicken', 0.1], ['st-cream', 0.012], ...seekhBase)],
  ['m-chatkhara-boti', 'Chatkhara Boti', 'چٹخارہ بوٹی', 'bbq', 230, 135, rc(['st-chicken', 0.09], ...seekhBase)],
  ['m-malai-leg', 'Malai Leg', 'ملائی لیگ', 'bbq', 430, 250, rc(['st-chicken', 0.32], ['st-cream', 0.02], ...bbqBase)],
  ['m-malai-seena', 'Malai Seena', 'ملائی سینہ', 'bbq', 480, 280, rc(['st-chicken', 0.32], ['st-cream', 0.02], ...bbqBase)],

  // Karahi
  ['m-chk-karahi', 'Chicken Karahi', 'چکن کڑاہی', 'karahi', 1600, 960, chickenKarahiBase],
  ['m-beef-karahi', 'Beef Karahi', 'بیف کڑاہی', 'karahi', 2000, 1200, beefKarahiBase],
  ['m-chk-achari', 'Chicken Achari Karahi', 'چکن اچاری کڑاہی', 'karahi', 1900, 1150, rc(...chickenKarahiBase, ['st-spices', 0.008])],
  ['m-beef-achari', 'Beef Achari Karahi', 'بیف اچاری کڑاہی', 'karahi', 2100, 1270, rc(...beefKarahiBase, ['st-spices', 0.008])],
  ['m-creamy-chk', 'Creamy Chicken Karahi', 'کریمی چکن کڑاہی', 'karahi', 1800, 1090, rc(...chickenKarahiBase, ['st-cream', 0.06], ['st-yogurt', 0.04])],
  ['m-creamy-beef', 'Creamy Beef Karahi', 'کریمی بیف کڑاہی', 'karahi', 2100, 1270, rc(...beefKarahiBase, ['st-cream', 0.06], ['st-yogurt', 0.04])],
  ['m-wp-chk', 'White Pepper Chicken Karahi', 'وائٹ پیپر چکن کڑاہی', 'karahi', 1800, 1090, rc(...chickenKarahiBase, ['st-cream', 0.05], ['st-yogurt', 0.03])],
  ['m-wp-beef', 'White Pepper Beef Karahi', 'وائٹ پیپر بیف کڑاہی', 'karahi', 2100, 1270, rc(...beefKarahiBase, ['st-cream', 0.05], ['st-yogurt', 0.03])],

  // Tandoor
  ['m-naan', 'Sada Naan', 'سادہ نان', 'tandoor', 30, 18, rc(['st-flour', 0.09], ['st-oil', 0.004])],
  ['m-roghni', 'Special Roghni Naan', 'اسپیشل روغنی نان', 'tandoor', 50, 30, rc(['st-flour', 0.1], ['st-ghee', 0.012], ['st-oil', 0.004])],
  ['m-khameeri', 'Khameeri Roti', 'خمیری روٹی', 'tandoor', 25, 15, rc(['st-flour', 0.1])],
  ['m-special-khameeri', 'Special Khameeri Roti', 'اسپیشل خمیری روٹی', 'tandoor', 30, 18, rc(['st-flour', 0.11], ['st-ghee', 0.006])],
  ['m-paratha', 'Tandoori Paratha', 'تندوری پراٹھا', 'tandoor', 60, 36, rc(['st-flour', 0.1], ['st-ghee', 0.02], ['st-oil', 0.01])],
  ['m-sada-roti', 'Sada Roti', 'سادہ روٹی', 'tandoor', 20, 12, rc(['st-flour', 0.08])],
  ['m-chapati', 'Chapati', 'چپاتی', 'tandoor', 20, 12, rc(['st-flour', 0.08])],
]

export const seedMenu: MenuItem[] = MENU_TUPLES.map(
  ([id, name, nameUr, categoryId, price, cost, recipe]) => ({
    id,
    name,
    nameUr,
    categoryId,
    price,
    cost,
    active: true,
    recipe,
  }),
)

const MENU_BY_ID = new Map(seedMenu.map((item) => [item.id, item]))

const KARAHI_IDS = seedMenu.filter((m) => m.categoryId === 'karahi').map((m) => m.id)
const BBQ_IDS = seedMenu.filter((m) => m.categoryId === 'bbq').map((m) => m.id)
const FRY_MAIN_IDS = ['m-leg-fry', 'm-seena-fry', 'm-chk-kabab-fry', 'm-beef-kabab-fry', 'm-tikka-fry', 'm-malai-boti-fry', 'm-jalfrezi', 'm-fish-fry']
const NAAN_IDS = ['m-naan', 'm-roghni', 'm-khameeri', 'm-special-khameeri', 'm-paratha', 'm-sada-roti', 'm-chapati']

/* ------------------------------------------------------------------ */
/* Order generation helpers                                            */
/* ------------------------------------------------------------------ */

const CUSTOMER_NAMES = [
  'Ahmed Khan',
  'Bilal Sheikh',
  'Hamza Malik',
  'Usman Tariq',
  'Faisal Butt',
  'Ayesha Noor',
  'Sana Javed',
  'Imran Shah',
  'Zeeshan Ali',
  'Rizwan Ahmed',
  'Kamran Akmal',
  'Nadeem Aslam',
  'Farhan Qureshi',
  'Mehwish Raza',
  'Adnan Bhatti',
]

const ADDRESSES = [
  'Johar Town',
  'Model Town',
  'Gulberg III',
  'DHA Phase 5',
  'Iqbal Town',
  'Wapda Town',
  'Cantt',
]

const PHONE_PREFIXES = ['0300', '0301', '0321', '0333', '0345']

const VOID_REASONS = [
  'Customer changed mind',
  'Duplicate order punched',
  'Wrong items punched',
  'Guest left before serving',
  'Bill dispute at counter',
]

const LINE_NOTES = ['Extra spicy', 'No onion', 'Less oil', 'Well done', 'No chilli']

const HOUR_WEIGHTS: Array<[number, number]> = [
  [11, 2],
  [12, 5],
  [13, 7],
  [14, 5],
  [15, 2],
  [16, 2],
  [17, 3],
  [18, 5],
  [19, 8],
  [20, 9],
  [21, 7],
  [22, 4],
  [23, 2],
]

function weightedHour(): number {
  const total = HOUR_WEIGHTS.reduce((sum, [, w]) => sum + w, 0)
  let roll = rand() * total
  for (const [hour, weight] of HOUR_WEIGHTS) {
    roll -= weight
    if (roll <= 0) return hour
  }
  return 20
}

function phone(): string {
  return `${pick(PHONE_PREFIXES)}-${String(randInt(1000000, 9999999))}`
}

function customerAt(withAddress: boolean): Customer {
  const customer: Customer = { name: pick(CUSTOMER_NAMES), phone: phone() }
  if (withAddress) customer.address = pick(ADDRESSES)
  return customer
}

interface LineCounter {
  n: number
}

function buildLines(type: OrderType, counter: LineCounter): OrderLine[] {
  const lines: OrderLine[] = []
  const add = (itemId: string, qty: number): void => {
    const item = MENU_BY_ID.get(itemId)
    if (!item || qty <= 0) return
    counter.n += 1
    lines.push({
      id: `l-${counter.n}`,
      itemId,
      name: item.name,
      qty,
      price: item.price,
      cost: item.cost,
    })
  }

  const roll = rand()
  if (roll < 0.38) {
    // Karahi meal — 1 karahi, naan, raita, salad.
    add(pick(KARAHI_IDS), chance(0.12) ? 2 : 1)
    add(pick(['m-naan', 'm-naan', 'm-roghni']), type === 'dine-in' ? randInt(3, 5) : randInt(2, 4))
    if (chance(0.68)) add('m-raita', randInt(1, 2))
    if (chance(0.5)) add('m-salad', 1)
    if (chance(0.16)) add(pick(FRY_MAIN_IDS), 1)
  } else if (roll < 0.66) {
    // BBQ platter — 2-3 different botis / kababs.
    const count = type === 'dine-in' ? randInt(2, 3) : randInt(2, 3)
    for (const itemId of shuffled(BBQ_IDS).slice(0, count)) {
      add(itemId, randInt(1, type === 'dine-in' ? 2 : 2))
    }
    add(pick(['m-naan', 'm-special-khameeri', 'm-roghni']), type === 'dine-in' ? randInt(3, 4) : randInt(2, 3))
    if (chance(0.55)) add('m-raita', 1)
    if (chance(0.38)) add('m-salad', 1)
  } else if (roll < 0.86) {
    // Fry + tandoor.
    add(pick(FRY_MAIN_IDS), 1)
    add(pick(['m-naan', 'm-khameeri', 'm-roghni']), randInt(2, 3))
    if (chance(0.55)) add('m-raita', 1)
    if (chance(0.32)) add('m-salad', 1)
  } else {
    // Light tandoor order.
    add(pick(NAAN_IDS), randInt(2, 5))
    if (chance(0.7)) add('m-raita', 1)
    if (chance(0.4)) add('m-salad', 1)
  }

  if (lines.length > 0 && chance(0.06)) {
    const line = lines[randInt(0, lines.length - 1)]
    line.note = pick(LINE_NOTES)
  }

  return lines
}

function cashTender(total: number, withChange: boolean): Payment {
  if (!withChange) return { method: 'cash', amount: total }
  const tendered = Math.ceil(total / 100) * 100 + (chance(0.18) ? 100 : 0)
  return { method: 'cash', amount: total, tendered, change: tendered - total }
}

function makePayments(total: number, withChange: boolean): Payment[] {
  if (total >= 500 && chance(0.035)) {
    const cash = roundTo(total * (0.4 + rand() * 0.2), 10)
    return [cashTender(cash, withChange), { method: 'card', amount: total - cash }]
  }
  const roll = rand()
  const method: PaymentMethod = roll < 0.7 ? 'cash' : roll < 0.84 ? 'card' : roll < 0.93 ? 'easypaisa' : 'jazzcash'
  return [method === 'cash' ? cashTender(total, withChange) : { method, amount: total }]
}

function pickTable(): DiningTable {
  const roll = rand()
  const pool =
    roll < 0.58
      ? seedTables.filter((t) => t.area === 'Main Hall')
      : roll < 0.86
        ? seedTables.filter((t) => t.area === 'Family Hall')
        : seedTables.filter((t) => t.area === 'Outdoor')
  return pick(pool)
}

interface DayInfo {
  date: Date
  key: string
  shift: Shift
  cashierId: string
  isToday: boolean
}

function buildDays(now: Date): DayInfo[] {
  const today = startOfDay(now)
  const days: DayInfo[] = []
  for (let offset = HISTORY_DAYS - 1; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset)
    const isToday = offset === 0
    const key = dayKeyOf(date)
    const cashierId = isToday ? 'u-ali' : date.getDate() % 2 === 0 ? 'u-ali' : 'u-sana'
    let openedAt = atTime(date, 10, 30)
    if (isToday && openedAt.getTime() > now.getTime()) {
      openedAt = new Date(Math.max(today.getTime() + 5 * 60_000, now.getTime() - 45 * 60_000))
    }
    const shift: Shift = {
      id: `sh-${key}`,
      cashierId,
      openedAt: iso(openedAt),
      openingCash: 5000,
      status: isToday ? 'open' : 'closed',
    }
    if (!isToday) shift.closedAt = iso(atTime(date, 23, 30))
    days.push({ date, key, shift, cashierId, isToday })
  }
  return days
}

function dailyCount(date: Date): number {
  const dow = date.getDay()
  const busy = dow === 5 || dow === 6 || dow === 0
  return busy ? randInt(85, 115) : randInt(62, 72)
}

function buildPaidOrder(
  day: DayInfo,
  type: OrderType,
  createdAt: Date,
  id: string,
  withChange: boolean,
  counter: LineCounter,
): Order {
  const lines = buildLines(type, counter)
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0)
  const discount = chance(0.07) ? roundTo(subtotal * (chance(0.5) ? 0.05 : 0.1), 10) : 0
  const isDelivery = type === 'delivery'
  const deliveryCharge = isDelivery ? seedSettings.deliveryCharge : 0
  const total = subtotal - discount + deliveryCharge
  const paidAt = addMinutes(createdAt, type === 'dine-in' ? randInt(25, 55) : randInt(10, 30))
  const table = type === 'dine-in' ? pickTable() : undefined

  const order: Order = {
    id,
    orderNo: '',
    createdAt: iso(createdAt),
    updatedAt: iso(paidAt),
    paidAt: iso(paidAt),
    type,
    tableId: table?.id,
    guests: table ? randInt(2, table.seats) : undefined,
    customer: isDelivery
      ? customerAt(true)
      : type === 'takeaway' && chance(0.3)
        ? customerAt(false)
        : undefined,
    riderId: isDelivery ? pick(seedRiders).id : undefined,
    deliveryStatus: isDelivery ? 'delivered' : undefined,
    deliveryCharge,
    cashierId: day.cashierId,
    shiftId: day.shift.id,
    lines,
    discount,
    subtotal,
    total,
    status: 'paid',
    payments: makePayments(total, withChange),
    kots: [],
  }
  return order
}

function generateOrders(days: DayInfo[], now: Date): { orders: Order[]; counter: LineCounter; seq: number } {
  const orders: Order[] = []
  const counter: LineCounter = { n: 0 }
  let seq = 0
  const changeCutoff = now.getTime() - 2 * 24 * 60 * 60_000

  for (const day of days) {
    const count = dailyCount(day.date)
    for (let i = 0; i < count; i += 1) {
      const createdAt = atTime(day.date, weightedHour(), randInt(0, 59), randInt(0, 59))
      if (createdAt.getTime() > now.getTime()) continue
      const roll = rand()
      const type: OrderType = roll < 0.45 ? 'dine-in' : roll < 0.75 ? 'takeaway' : 'delivery'
      seq += 1
      orders.push(
        buildPaidOrder(day, type, createdAt, `o-${seq}`, createdAt.getTime() >= changeCutoff, counter),
      )
    }
  }

  orders.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  return { orders, counter, seq }
}

/* ------------------------------------------------------------------ */
/* Open orders (tables + deliveries)                                   */
/* ------------------------------------------------------------------ */

function makeKot(no: number, createdAt: Date, lines: OrderLine[], status: 'pending' | 'ready'): Kot {
  return {
    no,
    createdAt: iso(createdAt),
    status,
    lines: lines.map((line) =>
      line.note ? { name: line.name, qty: line.qty, note: line.note } : { name: line.name, qty: line.qty },
    ),
  }
}

function buildOpenOrders(now: Date, today: DayInfo, counter: LineCounter): Order[] {
  const orders: Order[] = []
  const recent = (minutes: number): Date => {
    const floor = startOfDay(now).getTime() + 5 * 60_000
    return new Date(Math.max(floor, now.getTime() - minutes * 60_000))
  }
  let kotNo = 0

  const dineSpecs: Array<{ tableId: string; minutes: number; status: 'pending' | 'ready' }> = [
    { tableId: 'f-2', minutes: 46, status: 'pending' },
    { tableId: 't-3', minutes: 34, status: 'pending' },
    { tableId: 't-5', minutes: 25, status: 'ready' },
    { tableId: 'o-1', minutes: 17, status: 'pending' },
  ]

  dineSpecs.forEach((spec, index) => {
    const table = seedTables.find((t) => t.id === spec.tableId) ?? seedTables[0]
    const createdAt = recent(spec.minutes)
    const lines = buildLines('dine-in', counter)
    kotNo += 1
    const firstKot = kotNo
    lines.forEach((line) => {
      line.kotNo = firstKot
    })
    const kots: Kot[] = [makeKot(firstKot, addMinutes(createdAt, 2), lines, spec.status)]

    if (index === 0) {
      // Family Hall ordered a second round of naan.
      const naan = MENU_BY_ID.get('m-naan')
      if (naan) {
        counter.n += 1
        const extra: OrderLine = {
          id: `l-${counter.n}`,
          itemId: naan.id,
          name: naan.name,
          qty: 4,
          price: naan.price,
          cost: naan.cost,
          kotNo: kotNo + 1,
        }
        lines.push(extra)
        kotNo += 1
        kots.push(makeKot(kotNo, addMinutes(createdAt, 14), [extra], 'pending'))
      }
    }

    const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0)
    orders.push({
      id: `o-open-${index + 1}`,
      orderNo: '',
      createdAt: iso(createdAt),
      updatedAt: kots[kots.length - 1].createdAt,
      type: 'dine-in',
      tableId: table.id,
      guests: Math.min(table.seats, index === 0 ? 6 : randInt(2, table.seats)),
      deliveryCharge: 0,
      cashierId: today.cashierId,
      shiftId: today.shift.id,
      lines,
      discount: 0,
      subtotal,
      total: subtotal,
      status: 'open',
      payments: [],
      kots,
    })
  })

  const deliverySpecs: Array<{ minutes: number; status: 'preparing' | 'out'; riderId?: string }> = [
    { minutes: 22, status: 'preparing' },
    { minutes: 38, status: 'out', riderId: 'r-usman' },
  ]

  deliverySpecs.forEach((spec, index) => {
    const createdAt = recent(spec.minutes)
    const lines = buildLines('delivery', counter)
    kotNo += 1
    lines.forEach((line) => {
      line.kotNo = kotNo
    })
    const subtotal = lines.reduce((sum, line) => sum + line.price * line.qty, 0)
    const deliveryCharge = seedSettings.deliveryCharge
    orders.push({
      id: `o-open-d${index + 1}`,
      orderNo: '',
      createdAt: iso(createdAt),
      updatedAt: iso(addMinutes(createdAt, spec.status === 'out' ? 12 : 4)),
      type: 'delivery',
      customer: customerAt(true),
      riderId: spec.riderId,
      deliveryStatus: spec.status,
      deliveryCharge,
      cashierId: today.cashierId,
      shiftId: today.shift.id,
      lines,
      discount: 0,
      subtotal,
      total: subtotal + deliveryCharge,
      status: 'open',
      payments: [],
      kots: [makeKot(kotNo, addMinutes(createdAt, 2), lines, spec.status === 'out' ? 'ready' : 'pending')],
    })
  })

  return orders
}

/* ------------------------------------------------------------------ */
/* Voids                                                               */
/* ------------------------------------------------------------------ */

function buildVoids(orders: Order[], now: Date): VoidEntry[] {
  const todayKey = dayKeyOf(now)
  const candidates = orders.filter(
    (order) =>
      order.status === 'paid' &&
      !order.id.startsWith('o-open') &&
      dayKeyOf(new Date(order.createdAt)) !== todayKey &&
      order.createdAt < iso(addDays(now, -1)),
  )
  const chosen = shuffled(candidates).slice(0, 8)
  const voids: VoidEntry[] = []

  chosen.forEach((order, index) => {
    const voidedAt = addMinutes(new Date(order.paidAt ?? order.createdAt), randInt(8, 50))
    order.status = 'voided'
    order.updatedAt = iso(voidedAt)
    voids.push({
      id: `v-${index + 1}`,
      orderId: order.id,
      orderNo: order.orderNo,
      createdAt: iso(voidedAt),
      requestedBy: order.cashierId,
      approvedBy: 'u-owner',
      reason: pick(VOID_REASONS),
      amount: order.total,
    })
  })

  return voids.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/* ------------------------------------------------------------------ */
/* Shifts + drawer                                                     */
/* ------------------------------------------------------------------ */

function finalizeShifts(days: DayInfo[], orders: Order[]): void {
  const cashByShift = new Map<string, number>()
  for (const order of orders) {
    if (order.status !== 'paid' || !order.shiftId) continue
    for (const payment of order.payments) {
      if (payment.method !== 'cash') continue
      cashByShift.set(order.shiftId, (cashByShift.get(order.shiftId) ?? 0) + payment.amount)
    }
  }

  for (const day of days) {
    if (day.shift.status !== 'closed') continue
    const expected = day.shift.openingCash + (cashByShift.get(day.shift.id) ?? 0)
    day.shift.expectedCash = Math.round(expected)
    day.shift.closingCash = Math.max(0, Math.round(expected + roundTo(randInt(-30, 30), 10)))
  }
}

const MANUAL_DRAWER_NOTES = [
  'Change float top-up from safe',
  'Cash drop to safe',
  'Float adjusted for large note',
  'Petty cash — cleaning supplies',
  'Cash drop before dinner rush',
]

function buildDrawerEvents(days: DayInfo[], orders: Order[]): DrawerEvent[] {
  const events: DrawerEvent[] = []
  let seq = 0
  const push = (
    createdAt: string,
    userId: string,
    shiftId: string | undefined,
    reason: DrawerEvent['reason'],
    orderId?: string,
    note?: string,
  ): void => {
    seq += 1
    const event: DrawerEvent = { id: `d-${seq}`, createdAt, userId, reason }
    if (shiftId) event.shiftId = shiftId
    if (orderId) event.orderId = orderId
    if (note) event.note = note
    events.push(event)
  }

  for (const day of days) {
    push(day.shift.openedAt, day.shift.cashierId, day.shift.id, 'shift-open', undefined, 'Shift opened with Rs 5,000 float')
    if (day.shift.status === 'closed' && day.shift.closedAt) {
      push(
        day.shift.closedAt,
        day.shift.cashierId,
        day.shift.id,
        'shift-close',
        undefined,
        `Expected ${day.shift.expectedCash ?? 0} · Counted ${day.shift.closingCash ?? 0}`,
      )
    }
  }

  for (const order of orders) {
    if (!order.paidAt) continue
    if (!order.payments.some((payment) => payment.method === 'cash')) continue
    push(order.paidAt, order.cashierId, order.shiftId, 'sale', order.id)
  }

  for (let i = 0; i < 12; i += 1) {
    const day = days[days.length - 1 - randInt(0, 12)]
    push(
      iso(atTime(day.date, randInt(12, 19), randInt(0, 59))),
      day.cashierId,
      day.shift.id,
      'manual',
      undefined,
      pick(MANUAL_DRAWER_NOTES),
    )
  }

  return events.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/* ------------------------------------------------------------------ */
/* Stock + movements                                                   */
/* ------------------------------------------------------------------ */

function buildStock(orders: Order[], now: Date): { stock: StockItem[]; movements: StockMovement[] } {
  const usage = new Map<string, number>()
  const perDay = new Map<string, Map<string, number>>()
  const returns = new Map<string, number>()
  const voidedIds = new Set(orders.filter((order) => order.status === 'voided').map((order) => order.id))

  const addUsage = (stockId: string, qty: number, key: string): void => {
    usage.set(stockId, (usage.get(stockId) ?? 0) + qty)
    let byDay = perDay.get(stockId)
    if (!byDay) {
      byDay = new Map()
      perDay.set(stockId, byDay)
    }
    byDay.set(key, (byDay.get(key) ?? 0) + qty)
  }

  for (const order of orders) {
    if (!order.paidAt) continue
    const key = order.createdAt.slice(0, 10)
    for (const line of order.lines) {
      const item = MENU_BY_ID.get(line.itemId)
      if (!item) continue
      for (const part of item.recipe) {
        const qty = part.qty * line.qty
        addUsage(part.stockId, qty, key)
        if (voidedIds.has(order.id)) {
          returns.set(part.stockId, (returns.get(part.stockId) ?? 0) + qty)
        }
      }
    }
    if (order.type !== 'dine-in') addUsage('st-boxes', 1, key)
  }

  const stock = seedStock.map((item) => ({ ...item }))
  const movements: StockMovement[] = []
  let seq = 0
  const push = (createdAt: string, stockId: string, qty: number, type: StockMovement['type'], refId?: string, note?: string): void => {
    seq += 1
    const movement: StockMovement = { id: `m-${seq}`, createdAt, stockId, qty: round3(qty), type }
    if (refId) movement.refId = refId
    if (note) movement.note = note
    movements.push(movement)
  }

  for (const stockId of Array.from(perDay.keys())) {
    const byDay = perDay.get(stockId)
    if (!byDay) continue
    for (const [key, qty] of byDay) {
      if (qty < 0.001) continue
      push(iso(atTime(new Date(`${key}T12:00:00`), 22, 30)), stockId, -qty, 'sale')
    }
  }

  for (const order of orders) {
    if (order.status !== 'voided') continue
    const dayReturns = new Map<string, number>()
    for (const line of order.lines) {
      const item = MENU_BY_ID.get(line.itemId)
      if (!item) continue
      for (const part of item.recipe) {
        dayReturns.set(part.stockId, (dayReturns.get(part.stockId) ?? 0) + part.qty * line.qty)
      }
    }
    for (const [stockId, qty] of dayReturns) {
      push(order.updatedAt, stockId, qty, 'void-return', order.id)
    }
  }

  const lowOverrides: Record<string, number> = {
    'st-fish': 2.5,
    'st-cream': 1.2,
    'st-charcoal': 8,
    'st-boxes': 20,
  }

  const wastage = new Map<string, number>()
  for (const stockId of ['st-tomato', 'st-yogurt', 'st-chicken']) {
    let total = 0
    for (let i = 0; i < 2; i += 1) {
      const qty = randInt(1, 4)
      total += qty
      push(
        iso(atTime(addDays(startOfDay(now), -randInt(2, 24)), 17, randInt(0, 59))),
        stockId,
        -qty,
        'wastage',
        undefined,
        'Spoilage / trim waste',
      )
    }
    wastage.set(stockId, total)
  }

  for (const item of stock) {
    const used = usage.get(item.id) ?? 0
    const back = returns.get(item.id) ?? 0
    const wasted = wastage.get(item.id) ?? 0
    const average = used / HISTORY_DAYS
    const target = round3(lowOverrides[item.id] ?? Math.max(item.lowThreshold * 1.2, average * 3))
    item.qty = target

    const opening = round3(target * 0.6)
    const restockTotal = round3(target - opening + used + wasted - back)
    const openingDate = atTime(addDays(startOfDay(now), -(HISTORY_DAYS - 1)), 7, 30)
    push(iso(openingDate), item.id, opening, 'restock', undefined, 'Opening stock count')

    if (restockTotal > 0) {
      const first = round3(restockTotal * 0.3)
      const second = round3(restockTotal * 0.35)
      const third = round3(restockTotal - first - second)
      const drops: Array<[number, number]> = [
        [-(HISTORY_DAYS - 15), first],
        [-(HISTORY_DAYS - 27), second],
        [-6, third],
      ]
      for (const [offset, qty] of drops) {
        if (qty <= 0) continue
        push(
          iso(atTime(addDays(startOfDay(now), offset), 9, randInt(0, 59))),
          item.id,
          qty,
          'restock',
          undefined,
          `Supplier delivery — ${item.supplier ?? 'Cash & Carry'}`,
        )
      }
    }
  }

  movements.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { stock, movements }
}

/* ------------------------------------------------------------------ */
/* Audit log                                                           */
/* ------------------------------------------------------------------ */

function buildAuditLog(days: DayInfo[], orders: Order[], voids: VoidEntry[], movements: StockMovement[]): AuditLog[] {
  const entries: AuditLog[] = []
  let seq = 0
  const push = (createdAt: string, userId: string, action: string, details: string): void => {
    seq += 1
    entries.push({ id: `a-${seq}`, createdAt, userId, action, details })
  }

  const today = days[days.length - 1]
  push(today.shift.openedAt, today.cashierId, 'shift.open', 'Shift opened with Rs 5,000 opening cash')

  for (const entry of voids) {
    push(entry.createdAt, 'u-owner', 'order.void', `Voided ${entry.orderNo} (${entry.reason}) — Rs ${entry.amount}`)
  }

  const restocks = movements.filter((movement) => movement.type === 'restock' && movement.note !== 'Opening stock count').slice(0, 4)
  for (const movement of restocks) {
    push(movement.createdAt, 'u-owner', 'stock.restock', `Stock received — ${movement.stockId} (${movement.qty})`)
  }

  const recentPaid = orders.filter((order) => order.status === 'paid').slice(0, 4)
  for (const order of recentPaid) {
    push(order.paidAt ?? order.updatedAt, order.cashierId, 'order.settle', `Settled ${order.orderNo} — Rs ${order.total}`)
  }

  return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/* ------------------------------------------------------------------ */
/* Main seed                                                           */
/* ------------------------------------------------------------------ */

export function buildSeed(now: Date = new Date()): DemoData {
  rand = mulberry32(0x7a11a5)

  const days = buildDays(now)
  const { orders, counter } = generateOrders(days, now)
  const openOrders = buildOpenOrders(now, days[days.length - 1], counter)

  const allOrders = [...orders, ...openOrders].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  )
  allOrders.forEach((order, index) => {
    order.orderNo = `NP-${String(10001 + index).padStart(5, '0')}`
  })
  allOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const voids = buildVoids(allOrders, now)
  finalizeShifts(days, allOrders)
  const drawerEvents = buildDrawerEvents(days, allOrders)
  const { stock, movements } = buildStock(allOrders, now)
  const auditLog = buildAuditLog(days, allOrders, voids, movements)

  return {
    categories: seedCategories.map((category) => ({ ...category })),
    menu: seedMenu.map((item) => ({ ...item, recipe: item.recipe.map((part) => ({ ...part })) })),
    stock,
    tables: seedTables.map((table) => ({ ...table })),
    riders: seedRiders.map((rider) => ({ ...rider })),
    users: seedUsers.map((user) => ({ ...user })),
    orders: allOrders,
    voids,
    drawerEvents,
    shifts: days.map((day) => day.shift),
    stockMovements: movements,
    settings: { ...seedSettings },
    auditLog,
  }
}
