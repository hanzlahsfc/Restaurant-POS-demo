/**
 * 80mm thermal customer receipt.
 * Monospace, dashed rules, centred bilingual header, CODE128 order barcode.
 */

import type { CSSProperties } from 'react'
import { Barcode } from './Barcode'
import {
  cashierName,
  dateTimeStr,
  money,
  orderTypeLine,
  paymentLabel,
  riderName,
  tableName,
  timeStr,
} from './format'
import {
  amountCell,
  center,
  dashed,
  hairline,
  INK,
  MUTED,
  NASTALIQ,
  nowrap,
  paperStyle,
  row,
  sectionLabel,
  small,
  solid,
} from './styles'
import type { PrintData, PrintOrder } from './types'

export interface Receipt80Props {
  order: PrintOrder
  data?: PrintData
}

const DEFAULT_STORE = 'New Punjab Tikka Shop'
const DEFAULT_STORE_UR = 'نیو پنجاب تکہ شاپ'
const DEFAULT_TAGLINE = 'جو نام ہے اعتماد کا'
const DEFAULT_FOOTER = 'Shukriya! Thank you for dining with us.'

function MetaRow({
  label,
  value,
  strong,
  style,
}: {
  label: string
  value: string
  strong?: boolean
  style?: CSSProperties
}) {
  return (
    <div style={{ ...row, ...style }}>
      <span style={{ color: MUTED }}>{label}</span>
      <span style={{ fontWeight: strong ? 700 : 600, textAlign: 'right', wordBreak: 'break-word' }}>
        {value}
      </span>
    </div>
  )
}

export function Receipt80({ order, data }: Receipt80Props) {
  const settings = data?.settings
  const storeName = settings?.storeName || DEFAULT_STORE
  const storeNameUr = settings?.storeNameUr || DEFAULT_STORE_UR
  const tagline = settings?.tagline || DEFAULT_TAGLINE
  const footer = settings?.receiptFooter || DEFAULT_FOOTER

  const cashier = cashierName(order, data)
  const rider = riderName(order, data)
  const table = tableName(order, data)
  const delivery = order.deliveryCharge ?? 0
  const discount = order.discount ?? 0
  const subtotal = order.subtotal ?? 0
  const tax = Math.max(
    0,
    Math.round((order.total - (subtotal - discount + delivery)) * 100) / 100,
  )
  const itemCount = order.lines.reduce((sum, line) => sum + line.qty, 0)
  const payments = order.payments ?? []
  const paidTotal = payments.reduce((sum, p) => sum + p.amount, 0)
  const change = payments.reduce((sum, p) => {
    if (typeof p.change === 'number') return sum + p.change
    if (typeof p.tendered === 'number' && p.tendered > p.amount) return sum + (p.tendered - p.amount)
    return sum
  }, 0)
  const isDelivery = order.type === 'delivery'
  const typeText = orderTypeLine(order, data)

  return (
    <div style={paperStyle('80mm')} data-print-paper="receipt">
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
        <div style={{ ...small, marginTop: '2px', fontStyle: 'italic' }}>{tagline}</div>
        {settings?.address ? (
          <div style={{ ...small, marginTop: '2px' }}>{settings.address}</div>
        ) : null}
        <div style={{ ...small, marginTop: '3px', letterSpacing: '0.04em' }}>
          Family Hall · Home Delivery
        </div>
      </div>

      <div style={dashed} />

      {/* ── Order meta ─────────────────────────────────────────── */}
      <div style={{ ...row, marginBottom: '3px' }}>
        <span style={{ fontSize: '12px', fontWeight: 800, letterSpacing: '0.02em' }}>
          {order.orderNo}
        </span>
        <span style={{ ...nowrap, fontWeight: 700, fontSize: '10.5px' }}>
          {order.status === 'voided' ? 'VOIDED' : order.status === 'open' ? 'OPEN BILL' : 'PAID'}
        </span>
      </div>

      <MetaRow label="Type" value={typeText} strong />
      {order.type === 'dine-in' && table && order.guests ? (
        <MetaRow label="Guests" value={`${order.guests} ${order.guests === 1 ? 'guest' : 'guests'}`} />
      ) : null}
      {order.type === 'delivery' && order.customer?.name ? (
        <MetaRow label="Customer" value={order.customer.name} />
      ) : null}
      {order.type === 'delivery' && order.customer?.phone ? (
        <MetaRow label="Contact" value={order.customer.phone} />
      ) : null}
      {order.type === 'delivery' && order.customer?.address ? (
        <MetaRow label="Address" value={order.customer.address} />
      ) : null}
      {isDelivery && rider ? <MetaRow label="Rider" value={rider} /> : null}
      <MetaRow label="Date" value={dateTimeStr(order.createdAt)} />
      {cashier ? <MetaRow label="Cashier" value={cashier} /> : null}

      <div style={dashed} />

      {/* ── Items ──────────────────────────────────────────────── */}
      <div style={{ ...sectionLabel, marginTop: 0 }}>
        Items · {itemCount}
      </div>

      {order.lines.map((line, index) => (
        <div key={line.id ?? `${line.itemId ?? line.name}-${index}`} style={{ marginTop: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '7px' }}>
            <span style={{ minWidth: '17px', fontWeight: 700 }}>{line.qty}×</span>
            <span style={{ flex: 1, minWidth: 0, wordBreak: 'break-word' }}>{line.name}</span>
            <span style={amountCell}>{money(line.price * line.qty)}</span>
          </div>
          {line.note ? (
            <div
              style={{
                marginLeft: '24px',
                fontSize: '10px',
                fontStyle: 'italic',
                color: MUTED,
                lineHeight: 1.35,
              }}
            >
              » {line.note}
            </div>
          ) : null}
        </div>
      ))}

      <div style={solid} />

      {/* ── Totals ─────────────────────────────────────────────── */}
      <MetaRow label="Subtotal" value={money(subtotal)} />
      {discount > 0 ? <MetaRow label="Discount" value={`-${money(discount)}`} /> : null}
      {delivery > 0 ? <MetaRow label="Delivery" value={money(delivery)} /> : null}
      {tax > 0 ? <MetaRow label={`Tax (${settings?.taxRate ?? 0}%)`} value={money(tax)} /> : null}

      <div style={hairline} />

      <div style={{ ...row, alignItems: 'center' }}>
        <span style={{ fontSize: '13px', fontWeight: 800, letterSpacing: '0.06em' }}>TOTAL</span>
        <span style={{ fontSize: '16px', fontWeight: 800 }}>{money(order.total)}</span>
      </div>

      {/* ── Payments ───────────────────────────────────────────── */}
      {payments.length > 0 ? (
        <>
          <div style={dashed} />
          <div style={{ ...sectionLabel, marginTop: 0 }}>Payment</div>
          {payments.map((payment, index) => (
            <div key={`${payment.method}-${index}`} style={row}>
              <span>{paymentLabel(payment.method)}</span>
              <span style={amountCell}>{money(payment.amount)}</span>
            </div>
          ))}
          {change > 0 ? (
            <div style={{ ...row, marginTop: '1px' }}>
              <span style={{ color: MUTED }}>Change</span>
              <span style={{ ...amountCell, fontWeight: 700 }}>{money(change)}</span>
            </div>
          ) : null}
          {payments.length > 1 ? (
            <div style={{ ...row, marginTop: '2px', fontSize: '9.5px', color: MUTED }}>
              <span>Total received</span>
              <span style={amountCell}>{money(paidTotal)}</span>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div style={dashed} />
          <div style={{ ...center, fontSize: '10px', color: MUTED }}>
            {order.status === 'open' ? 'Payment pending' : 'No payment recorded'}
          </div>
        </>
      )}

      {/* ── Footer ─────────────────────────────────────────────── */}
      <div style={dashed} />
      <div style={center}>
        <div style={{ fontSize: '10.5px', fontWeight: 700, lineHeight: 1.4 }}>{footer}</div>
        <div
          style={{
            fontFamily: NASTALIQ,
            fontSize: '14px',
            lineHeight: 1.9,
            direction: 'rtl',
            marginTop: '1px',
          }}
        >
          تشریف آوری کا شکریہ
        </div>
        <div style={{ ...small, marginTop: '2px' }}>
          Printed {dateTimeStr(new Date())}
        </div>
      </div>

      <div style={{ marginTop: '7px', marginBottom: '2px' }}>
        <Barcode value={order.orderNo || 'NP-00000'} height={36} barWidth={1.45} fontSize={9} />
      </div>

      <div
        style={{
          ...center,
          fontSize: '8px',
          letterSpacing: '0.18em',
          color: '#6b7280',
          textTransform: 'uppercase',
          marginTop: '4px',
        }}
      >
        TikkaPOS
      </div>

      <div
        style={{
          marginTop: '3px',
          textAlign: 'center',
          fontSize: '7px',
          letterSpacing: '0.32em',
          color: '#d1d5db',
        }}
        aria-hidden
      >
        • • • • • • • • • • • • • • • • • • •
      </div>
      <div style={{ height: '2px', background: INK, marginTop: '2px', opacity: 0.08 }} />
    </div>
  )
}

export default Receipt80
