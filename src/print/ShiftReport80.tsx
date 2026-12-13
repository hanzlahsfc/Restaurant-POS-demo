/**
 * 80mm end-of-shift (Z) report.
 * All figures are derived from the passed data; a caller may override any
 * number through `summary`. Inline styles only so it prints from an iframe.
 */

import { Barcode } from './Barcode'
import { dateStr, money, num, shortShiftId, timeStr } from './format'
import {
  amountCell,
  center,
  dashed,
  hairline,
  INK,
  MUTED,
  NASTALIQ,
  paperStyle,
  row,
  sectionLabel,
  small,
  solid,
} from './styles'
import type { PrintData, PrintShift, ShiftSummary } from './types'

export interface ShiftReport80Props {
  shift: PrintShift
  data?: PrintData
  /** Pre-computed figures (e.g. from the shift page). Derived when omitted. */
  summary?: Partial<ShiftSummary>
  /** Label used in the header, defaults to "Shift Report". */
  title?: string
}

const DEFAULT_STORE = 'New Punjab Tikka Shop'
const DEFAULT_STORE_UR = 'نیو پنجاب تکہ شاپ'

function time(value?: string): number {
  if (!value) return Number.NaN
  const t = new Date(value).getTime()
  return Number.isNaN(t) ? Number.NaN : t
}

function inRange(iso: string | undefined, from: number, to: number): boolean {
  const t = time(iso)
  if (Number.isNaN(t)) return false
  return t >= from && t <= to
}

function durationLabel(from?: string, to?: string): string {
  const start = time(from)
  const end = time(to ?? new Date().toISOString())
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '—'
  const minutes = Math.max(0, Math.round((end - start) / 60_000))
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m} min`
  return `${h}h ${String(m).padStart(2, '0')}m`
}

function emptySummary(): ShiftSummary {
  return {
    orders: 0,
    gross: 0,
    discounts: 0,
    netSales: 0,
    delivery: 0,
    tax: 0,
    cash: 0,
    card: 0,
    easypaisa: 0,
    jazzcash: 0,
    collected: 0,
    voids: 0,
    drawerOpens: 0,
    openingCash: 0,
    expectedCash: 0,
  }
}

function shiftWindow(shift: PrintShift): { from: number; to: number } {
  const start = time(shift.openedAt)
  const end = shift.closedAt ? time(shift.closedAt) : Date.now()
  return {
    from: Number.isNaN(start) ? 0 : start,
    to: Number.isNaN(end) ? Date.now() : end,
  }
}

/**
 * Orders belonging to a shift: prefer the explicit shiftId stamp, otherwise
 * fall back to the time window (and cashier), so reports still work while
 * other pages are being wired up.
 */
function shiftOrders(shift: PrintShift, data: PrintData | undefined) {
  const { from, to } = shiftWindow(shift)
  const allOrders = data?.orders ?? []
  const tagged = shift.id ? allOrders.filter((order) => order.shiftId === shift.id) : []
  const inWindow = allOrders.filter(
    (order) =>
      inRange(order.createdAt, from, to) &&
      (!shift.cashierId || !order.cashierId || order.cashierId === shift.cashierId),
  )
  return (tagged.length > 0 ? tagged : inWindow).filter(
    (order) => !order.status || order.status === 'paid',
  )
}

function deriveSummary(shift: PrintShift, data?: PrintData): ShiftSummary {
  const summary = emptySummary()
  const { from, to } = shiftWindow(shift)
  const orders = shiftOrders(shift, data)

  const pay = (method: string) =>
    orders.reduce(
      (sum, order) =>
        sum +
        (order.payments ?? [])
          .filter((p) => p.method === method)
          .reduce((s, p) => s + (Number(p.amount) || 0), 0),
      0,
    )

  for (const order of orders) {
    const subtotal = Number(order.subtotal) || 0
    const discount = Number(order.discount) || 0
    const delivery = Number(order.deliveryCharge) || 0
    const total = Number(order.total) || 0
    const tax = Math.max(0, Math.round((total - (subtotal - discount + delivery)) * 100) / 100)
    summary.orders += 1
    summary.gross += subtotal
    summary.discounts += discount
    summary.delivery += delivery
    summary.tax += tax
    summary.netSales += total
    summary.collected += (order.payments ?? []).reduce((s, p) => s + (Number(p.amount) || 0), 0)
  }

  summary.cash = pay('cash')
  summary.card = pay('card')
  summary.easypaisa = pay('easypaisa')
  summary.jazzcash = pay('jazzcash')

  summary.voids = (data?.voids ?? []).filter((v) => inRange(v.createdAt, from, to)).length
  summary.drawerOpens = (data?.drawerEvents ?? []).filter(
    (e) => e.reason === 'manual' && inRange(e.createdAt, from, to),
  ).length

  summary.openingCash = Number(shift.openingCash) || 0
  summary.expectedCash =
    typeof shift.expectedCash === 'number'
      ? shift.expectedCash
      : summary.openingCash + summary.cash

  if (typeof shift.closingCash === 'number') {
    summary.closingCash = shift.closingCash
    summary.difference = shift.closingCash - summary.expectedCash
  }

  return summary
}

function topItems(data: PrintData | undefined, shift: PrintShift, limit = 6) {
  const orders = shiftOrders(shift, data)
  const map = new Map<string, { name: string; qty: number; revenue: number }>()
  for (const order of orders) {
    for (const line of order.lines) {
      const key = line.itemId ?? line.name
      const current = map.get(key) ?? { name: line.name, qty: 0, revenue: 0 }
      current.qty += Number(line.qty) || 0
      current.revenue += (Number(line.qty) || 0) * (Number(line.price) || 0)
      map.set(key, current)
    }
  }
  return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, limit)
}

function SummaryRow({
  label,
  value,
  strong,
  tone,
}: {
  label: string
  value: string
  strong?: boolean
  tone?: 'muted'
}) {
  return (
    <div style={{ ...row, margin: strong ? '2px 0' : 0 }}>
      <span style={{ color: tone === 'muted' ? MUTED : INK, fontWeight: strong ? 800 : 600 }}>{label}</span>
      <span
        style={{
          ...amountCell,
          fontWeight: strong ? 800 : 600,
          fontSize: strong ? '12px' : undefined,
        }}
      >
        {value}
      </span>
    </div>
  )
}

function Signature({ label }: { label: string }) {
  return (
    <div style={{ flex: 1, textAlign: 'center' }}>
      <div style={{ borderTop: '1px solid ' + INK, marginTop: '18px', paddingTop: '3px', fontSize: '8px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: MUTED }}>
        {label}
      </div>
    </div>
  )
}

export function ShiftReport80({ shift, data, summary: override, title = 'Shift Report' }: ShiftReport80Props) {
  const derived = deriveSummary(shift, data)
  const summary: ShiftSummary = { ...derived, ...override }
  const settings = data?.settings
  const storeName = settings?.storeName || DEFAULT_STORE
  const storeNameUr = settings?.storeNameUr || DEFAULT_STORE_UR
  const cashier = data?.users?.find((u) => u.id === shift.cashierId)?.name ?? '—'
  const isOpen = !shift.status || shift.status === 'open'
  const counted = typeof summary.closingCash === 'number' ? summary.closingCash : undefined
  const expected = summary.expectedCash
  const difference = typeof counted === 'number' ? counted - expected : summary.difference
  const payments: { method: string; label: string; amount: number }[] = [
    { method: 'cash', label: 'Cash', amount: summary.cash },
    { method: 'card', label: 'Card', amount: summary.card },
    { method: 'easypaisa', label: 'Easypaisa', amount: summary.easypaisa },
    { method: 'jazzcash', label: 'JazzCash', amount: summary.jazzcash },
  ]
  const paidSplit = payments.filter((p) => p.amount > 0)
  const items = topItems(data, shift)
  const barcodeValue = shift.id || `SHIFT-${(shift.openedAt || '').slice(0, 10)}`

  return (
    <div style={paperStyle('80mm')} data-print-paper="shift-report">
      {/* ── Header ─────────────────────────────────────────────── */}
      <div style={center}>
        <div
          style={{
            fontFamily: NASTALIQ,
            fontSize: '19px',
            lineHeight: 1.9,
            direction: 'rtl',
            paddingBottom: '1px',
          }}
        >
          {storeNameUr}
        </div>
        <div
          style={{
            fontSize: '15px',
            fontWeight: 800,
            letterSpacing: '0.055em',
            textTransform: 'uppercase',
            lineHeight: 1.25,
          }}
        >
          {storeName}
        </div>
        <div
          style={{
            marginTop: '5px',
            fontSize: '10px',
            fontWeight: 800,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            borderTop: '1.5px solid ' + INK,
            borderBottom: '1.5px solid ' + INK,
            padding: '3px 0',
          }}
        >
          {title}
        </div>
        <div style={{ ...small, marginTop: '2px' }}>
          {isOpen ? 'Open shift snapshot' : 'Closed shift · Z-report'}
        </div>
      </div>

      <div style={dashed} />

      {/* ── Shift meta ─────────────────────────────────────────── */}
      <SummaryRow label="Shift" value={shortShiftId(shift.id)} />
      <SummaryRow label="Cashier" value={cashier} />
      <div style={{ ...row }}>
        <span style={{ color: MUTED }}>Opened</span>
        <span style={{ ...amountCell, fontWeight: 600 }}>
          {dateStr(shift.openedAt)} · {timeStr(shift.openedAt)}
        </span>
      </div>
      <div style={{ ...row }}>
        <span style={{ color: MUTED }}>{shift.closedAt ? 'Closed' : 'As of'}</span>
        <span style={{ ...amountCell, fontWeight: 600 }}>
          {dateStr(shift.closedAt ?? new Date().toISOString())} ·{' '}
          {timeStr(shift.closedAt ?? new Date().toISOString())}
        </span>
      </div>
      <SummaryRow label="Duration" value={durationLabel(shift.openedAt, shift.closedAt)} />
      <div style={{ ...row }}>
        <span style={{ color: MUTED }}>Status</span>
        <span style={{ ...amountCell, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', fontSize: '9.5px' }}>
          {isOpen ? '● Open' : 'Closed'}
        </span>
      </div>

      <div style={dashed} />

      {/* ── Sales ──────────────────────────────────────────────── */}
      <div style={{ ...sectionLabel, marginTop: 0 }}>Sales</div>
      <SummaryRow label={`Orders (${num(summary.orders)})`} value={money(summary.gross)} />
      <SummaryRow label="Discounts" value={summary.discounts > 0 ? `-${money(summary.discounts)}` : money(0)} />
      <SummaryRow label="Delivery charges" value={money(summary.delivery)} />
      <SummaryRow label={`Tax${settings?.taxRate ? ` (${settings.taxRate}%)` : ''}`} value={money(summary.tax)} />
      <div style={hairline} />
      <SummaryRow label="Net sales" value={money(summary.netSales)} strong />

      <div style={dashed} />

      {/* ── Payment mix ────────────────────────────────────────── */}
      <div style={{ ...sectionLabel, marginTop: 0 }}>Payments received</div>
      {paidSplit.length === 0 ? (
        <div style={{ ...small, padding: '2px 0' }}>No payments recorded this shift.</div>
      ) : (
        paidSplit.map((p) => <SummaryRow key={p.method} label={p.label} value={money(p.amount)} />)
      )}
      <div style={hairline} />
      <SummaryRow label="Collected" value={money(summary.collected)} strong />
      {Math.abs(summary.collected - summary.netSales) > 0.5 ? (
        <div style={{ ...row, fontSize: '9px', color: MUTED }}>
          <span>Unpaid / rounding</span>
          <span style={amountCell}>{money(summary.netSales - summary.collected)}</span>
        </div>
      ) : null}

      <div style={dashed} />

      {/* ── Drawer ─────────────────────────────────────────────── */}
      <div style={{ ...sectionLabel, marginTop: 0 }}>Cash drawer</div>
      <SummaryRow label="Opening float" value={money(summary.openingCash)} />
      <SummaryRow label="Cash sales" value={money(summary.cash)} />
      <SummaryRow label="Expected in drawer" value={money(expected)} strong />
      <SummaryRow label="Counted" value={typeof counted === 'number' ? money(counted) : '—'} />
      <div style={hairline} />
      <div style={{ ...row, alignItems: 'center' }}>
        <span style={{ fontWeight: 800, letterSpacing: '0.04em' }}>OVER / SHORT</span>
        <span style={{ ...amountCell, fontSize: '14px', fontWeight: 800 }}>
          {typeof difference === 'number'
            ? `${difference === 0 ? '' : difference > 0 ? '+' : '-'}${money(Math.abs(difference))}`
            : '—'}
        </span>
      </div>
      {typeof difference === 'number' && difference !== 0 ? (
        <div style={{ ...center, fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: MUTED }}>
          {difference > 0 ? 'Drawer over' : 'Drawer short'}
        </div>
      ) : null}

      <div style={dashed} />

      {/* ── Activity ───────────────────────────────────────────── */}
      <div style={{ ...sectionLabel, marginTop: 0 }}>Activity</div>
      <SummaryRow label="Voids" value={`${num(summary.voids)}`} />
      <SummaryRow label="Manual drawer opens" value={`${num(summary.drawerOpens)}`} />
      {typeof summary.difference === 'number' && summary.closingCash == null ? (
        <SummaryRow label="Reported difference" value={money(summary.difference)} />
      ) : null}

      {/* ── Top sellers ────────────────────────────────────────── */}
      {items.length > 0 ? (
        <>
          <div style={dashed} />
          <div style={{ ...sectionLabel, marginTop: 0 }}>Top sellers · shift</div>
          {items.map((item, index) => (
            <div key={`${item.name}-${index}`} style={{ ...row, marginTop: '2px' }}>
              <span style={{ minWidth: 0, wordBreak: 'break-word' }}>
                <span style={{ color: MUTED }}>{index + 1}. </span>
                {item.name}
              </span>
              <span style={{ ...amountCell, ...small }}>
                {item.qty} × · {money(item.revenue)}
              </span>
            </div>
          ))}
        </>
      ) : null}

      <div style={solid} />

      {/* ── Sign-off ───────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '14px', marginTop: '2px' }}>
        <Signature label="Cashier" />
        <Signature label="Manager" />
      </div>

      <div style={{ ...center, marginTop: '9px' }}>
        <div style={{ fontSize: '8.5px', color: MUTED, letterSpacing: '0.04em' }}>
          Generated {dateStr(new Date())} · {timeStr(new Date())} · TikkaPOS
        </div>
      </div>

      <div style={{ marginTop: '6px' }}>
        <Barcode value={barcodeValue} height={30} barWidth={1.25} fontSize={8} />
      </div>
    </div>
  )
}

export default ShiftReport80
