/**
 * 80mm kitchen order ticket (KOT).
 * Big ticket number, no prices, dashed separators, inline styles only.
 */

import type { CSSProperties } from 'react'
import { cashierName, dateStr, orderTypeLine, timeStr } from './format'
import {
  center,
  dashed,
  INK,
  MONO,
  MUTED,
  NASTALIQ,
  nowrap,
  paperStyle,
  row,
  small,
  solid,
} from './styles'
import type { PrintData, PrintKot, PrintOrder } from './types'

export interface KotTicketProps {
  order: PrintOrder
  /** The specific KOT to print. Defaults to the latest ticket on the order. */
  kot?: PrintKot
  data?: PrintData
  /** Small label in the header, e.g. "Kitchen Copy". */
  copyLabel?: string
}

const DEFAULT_STORE = 'New Punjab Tikka Shop'
const DEFAULT_STORE_UR = 'نیو پنجاب تکہ شاپ'

function resolveKot(order: PrintOrder, kot?: PrintKot): PrintKot | undefined {
  if (kot) return kot
  if (order.kots && order.kots.length > 0) return order.kots[order.kots.length - 1]
  return undefined
}

export function KotTicket({ order, kot, data, copyLabel = 'Kitchen Copy' }: KotTicketProps) {
  const ticket = resolveKot(order, kot)
  const lineKotNos = order.lines
    .map((line) => line.kotNo)
    .filter((n): n is number => typeof n === 'number')
  const fallbackNo = lineKotNos.length > 0 ? Math.max(...lineKotNos) : undefined
  const lines =
    ticket?.lines ??
    (fallbackNo != null ? order.lines.filter((line) => line.kotNo === fallbackNo) : order.lines)
  const no = ticket?.no ?? fallbackNo
  const createdAt = ticket?.createdAt ?? order.createdAt
  const status = ticket?.status ?? 'pending'

  const storeName = data?.settings?.storeName || DEFAULT_STORE
  const storeNameUr = data?.settings?.storeNameUr || DEFAULT_STORE_UR
  const cashier = cashierName(order, data)
  const typeText = orderTypeLine(order, data)
  const totalQty = lines.reduce((sum, line) => sum + line.qty, 0)
  const isDelivery = order.type === 'delivery'
  const isDineIn = order.type === 'dine-in'

  const stamp: CSSProperties = {
    display: 'inline-block',
    border: '1.5px solid ' + INK,
    borderRadius: '3px',
    padding: '1px 7px',
    fontSize: '9px',
    fontWeight: 800,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
  }

  return (
    <div style={paperStyle('80mm')} data-print-paper="kot">
      {/* Header */}
      <div style={center}>
        <div style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.26em', textTransform: 'uppercase' }}>
          Kitchen Order Ticket
        </div>
        <div style={{ ...small, marginTop: '1px' }}>{copyLabel}</div>
      </div>

      <div style={solid} />

      <div style={{ ...row, alignItems: 'baseline' }}>
        <div>
          <div style={{ fontSize: '9px', letterSpacing: '0.16em', color: MUTED, textTransform: 'uppercase' }}>
            KOT
          </div>
          <div
            style={{
              fontSize: '46px',
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {no != null ? `#${no}` : '—'}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={stamp}>{status === 'ready' ? 'Ready' : 'Pending'}</div>
          <div style={{ ...small, marginTop: '4px', fontWeight: 700, color: INK }}>{order.orderNo}</div>
        </div>
      </div>

      <div style={dashed} />

      {/* Where it goes */}
      <div style={{ fontSize: '15px', fontWeight: 800, lineHeight: 1.3 }}>{typeText}</div>
      {isDineIn && order.guests ? (
        <div style={{ ...small, marginTop: '1px' }}>
          {order.guests} {order.guests === 1 ? 'guest' : 'guests'}
        </div>
      ) : null}
      {isDelivery && order.customer?.name ? (
        <div style={{ ...small, marginTop: '2px' }}>
          <span style={{ color: MUTED }}>Customer: </span>
          <span style={{ fontWeight: 700, color: INK }}>{order.customer.name}</span>
        </div>
      ) : null}
      {isDelivery && order.customer?.address ? (
        <div style={{ ...small, marginTop: '1px', wordBreak: 'break-word' }}>{order.customer.address}</div>
      ) : null}

      <div style={{ ...row, marginTop: '4px' }}>
        <span style={{ ...small }}>
          {dateStr(createdAt)} · <span style={{ fontWeight: 700, color: INK }}>{timeStr(createdAt)}</span>
        </span>
        {cashier ? <span style={{ ...small, ...nowrap }}>{cashier}</span> : null}
      </div>

      <div style={dashed} />

      {/* Items */}
      <div style={{ ...row, marginBottom: '2px' }}>
        <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase' }}>
          Items
        </span>
        <span style={{ fontSize: '9px', fontWeight: 800, letterSpacing: '0.1em', color: MUTED }}>
          {totalQty} pcs
        </span>
      </div>

      {lines.length === 0 ? (
        <div style={{ ...center, ...small, padding: '8px 0' }}>No items on this ticket</div>
      ) : (
        lines.map((line, index) => (
          <div
            key={`${line.name}-${index}`}
            style={{
              padding: '5px 0 4px',
              borderBottom: index === lines.length - 1 ? 'none' : '1px dotted #9ca3af',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
              <span
                style={{
                  minWidth: '30px',
                  fontSize: '18px',
                  fontWeight: 900,
                  lineHeight: 1.15,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {line.qty}×
              </span>
              <span style={{ flex: 1, minWidth: 0, fontSize: '13px', fontWeight: 700, lineHeight: 1.3, wordBreak: 'break-word' }}>
                {line.name}
              </span>
            </div>
            {line.note ? (
              <div
                style={{
                  marginLeft: '38px',
                  marginTop: '2px',
                  padding: '2px 6px',
                  borderLeft: '2px solid ' + INK,
                  fontSize: '10.5px',
                  fontStyle: 'italic',
                  color: '#1f2937',
                  lineHeight: 1.35,
                  wordBreak: 'break-word',
                }}
              >
                {line.note}
              </div>
            ) : null}
          </div>
        ))
      )}

      <div style={solid} />

      {isDelivery ? (
        <div
          style={{
            ...center,
            fontSize: '11px',
            fontWeight: 800,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            border: '1.5px solid ' + INK,
            borderRadius: '3px',
            padding: '3px 0',
          }}
        >
          Delivery · Pack Separately
        </div>
      ) : (
        <div style={{ ...center, fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          Prepare immediately
        </div>
      )}

      <div style={{ ...center, marginTop: '8px' }}>
        <div
          style={{
            fontFamily: NASTALIQ,
            fontSize: '14px',
            lineHeight: 1.9,
            direction: 'rtl',
          }}
        >
          {storeNameUr}
        </div>
        <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.06em' }}>{storeName}</div>
        <div style={{ fontSize: '8px', color: MUTED, marginTop: '2px', letterSpacing: '0.05em' }}>
          {order.orderNo} · Printed {timeStr(new Date())}
        </div>
        <div style={{ fontSize: '8px', color: MUTED, letterSpacing: '0.18em', marginTop: '3px' }}>
          TikkaPOS
        </div>
      </div>

      <div
        style={{
          marginTop: '6px',
          borderTop: '2px solid ' + INK,
          fontFamily: MONO,
          fontSize: '7px',
          color: '#d1d5db',
          textAlign: 'center',
          letterSpacing: '0.3em',
          paddingTop: '2px',
        }}
        aria-hidden
      >
        ••••••••••••••••••••••••
      </div>
    </div>
  )
}

export default KotTicket
