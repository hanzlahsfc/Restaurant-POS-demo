/**
 * Local print fallbacks for the POS screen (Agent 2).
 *
 * Agent 13 owns src/print/*. These two components mirror the agreed public API
 * (KotTicket / PrintPreviewModal) so the POS keeps compiling and printing even
 * while the shared print module is still landing.
 */

import { useRef, type ReactNode } from 'react'
import type { Kot, Order, DemoData, DiningTable } from '../../lib/types'
import { Button, Modal } from '../../components/ui'
import { formatTime } from '../../lib/format'

const INK = '#141414'
const MUTED = '#5b5b5b'
const NASTALIQ = "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif"
const MONO = "'Courier New', ui-monospace, monospace"

function tableLabel(order: Order, data?: DemoData): string {
  if (order.type !== 'dine-in') return order.type === 'delivery' ? 'HOME DELIVERY' : 'TAKEAWAY'
  const table: DiningTable | undefined = data?.tables.find((t) => t.id === order.tableId)
  return table ? `TABLE ${table.name} · ${table.area}` : 'DINE-IN'
}

export interface KotTicketProps {
  order: Order
  kot: Kot
  data?: DemoData
}

/** 80mm kitchen ticket — big KOT number, no prices. */
export function KotTicket({ order, kot, data }: KotTicketProps) {
  return (
    <div
      style={{
        width: '72mm',
        margin: '0 auto',
        background: '#fff',
        color: INK,
        fontFamily: MONO,
        fontSize: '11.5px',
        lineHeight: 1.45,
        padding: '6mm 4mm 5mm',
      }}
      data-print-paper="kot"
    >
      <div style={{ textAlign: 'center', borderBottom: `2px solid ${INK}`, paddingBottom: '6px' }}>
        <div style={{ fontSize: '10px', letterSpacing: '0.32em', fontWeight: 700 }}>
          KITCHEN ORDER
        </div>
        <div style={{ fontFamily: NASTALIQ, fontSize: '16px', lineHeight: 1.8, direction: 'rtl' }}>
          باورچی خانہ
        </div>
        <div
          style={{
            marginTop: '2px',
            fontSize: '34px',
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
          }}
        >
          KOT #{kot.no}
        </div>
        <div style={{ fontSize: '10.5px', fontWeight: 700, marginTop: '2px' }}>{order.orderNo}</div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '7px 0',
          borderBottom: `1px dashed ${MUTED}`,
          fontSize: '11px',
        }}
      >
        <div>
          <div style={{ fontWeight: 800 }}>{tableLabel(order, data)}</div>
          {order.type === 'dine-in' && order.guests ? (
            <div style={{ color: MUTED }}>{order.guests} guests</div>
          ) : null}
          {order.type === 'delivery' && order.customer?.name ? (
            <div style={{ color: MUTED }}>{order.customer.name}</div>
          ) : null}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 800 }}>{formatTime(kot.createdAt)}</div>
          <div style={{ color: MUTED, textTransform: 'uppercase' }}>{order.type}</div>
        </div>
      </div>

      <div style={{ padding: '8px 0 4px' }}>
        {kot.lines.map((line, index) => (
          <div key={`${line.name}-${index}`} style={{ marginBottom: '7px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
              <span style={{ fontSize: '16px', fontWeight: 800, minWidth: '26px' }}>
                {line.qty}×
              </span>
              <span style={{ fontSize: '14px', fontWeight: 700, flex: 1 }}>{line.name}</span>
            </div>
            {line.note ? (
              <div
                style={{
                  marginLeft: '34px',
                  fontSize: '11px',
                  fontWeight: 700,
                  border: `1px solid ${INK}`,
                  borderRadius: '3px',
                  padding: '1px 5px',
                  display: 'inline-block',
                  marginTop: '2px',
                  textTransform: 'uppercase',
                }}
              >
                ! {line.note}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div style={{ borderTop: `2px solid ${INK}`, paddingTop: '7px', marginTop: '2px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '10px',
            color: MUTED,
          }}
        >
          <span>Fire fast · serve hot</span>
          <span>{kot.lines.reduce((sum, line) => sum + line.qty, 0)} pcs</span>
        </div>
        <div
          style={{
            textAlign: 'center',
            marginTop: '10px',
            fontFamily: NASTALIQ,
            direction: 'rtl',
            fontSize: '13px',
            lineHeight: 1.8,
          }}
        >
          فوری تیار کریں
        </div>
        <div
          style={{
            textAlign: 'center',
            marginTop: '2px',
            fontSize: '8px',
            letterSpacing: '0.22em',
            color: '#777',
          }}
        >
          TIKKAPOS · KITCHEN COPY
        </div>
      </div>
    </div>
  )
}

export interface PrintPreviewModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  size?: '80mm' | 'A4'
  footer?: ReactNode
}

/**
 * Paper preview + print. Clones the rendered paper into a hidden iframe so
 * thermal widths and inline styles survive the print dialog.
 */
export function PrintPreviewModal({
  open,
  onClose,
  title,
  children,
  size = '80mm',
  footer,
}: PrintPreviewModalProps) {
  const paperRef = useRef<HTMLDivElement>(null)

  const print = () => {
    const paper = paperRef.current
    if (!paper || typeof document === 'undefined') return
    const iframe = document.createElement('iframe')
    iframe.setAttribute('aria-hidden', 'true')
    iframe.style.position = 'fixed'
    iframe.style.right = '0'
    iframe.style.bottom = '0'
    iframe.style.width = '0'
    iframe.style.height = '0'
    iframe.style.border = '0'
    document.body.appendChild(iframe)
    const frameDoc = iframe.contentWindow?.document
    if (!frameDoc) {
      iframe.remove()
      return
    }
    const pageWidth = size === '80mm' ? '80mm' : '210mm'
    frameDoc.open()
    frameDoc.write(
      `<!doctype html><html><head><meta charset="utf-8" /><style>
        @page { size: ${pageWidth} auto; margin: 0; }
        html, body { margin: 0; padding: 0; background: #fff; }
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        svg { max-width: 100%; }
      </style></head><body>${paper.innerHTML}</body></html>`,
    )
    frameDoc.close()
    window.setTimeout(() => {
      try {
        iframe.contentWindow?.focus()
        iframe.contentWindow?.print()
      } finally {
        window.setTimeout(() => iframe.remove(), 1500)
      }
    }, 120)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="hidden text-[11px] text-muted sm:block">Thermal {size} · preview</p>
          <div className="flex w-full gap-2 sm:w-auto">
            <Button variant="outline" size="md" onClick={onClose} className="flex-1 sm:flex-none">
              Close
            </Button>
            <Button size="md" onClick={print} className="flex-1 sm:flex-none">
              Print
            </Button>
          </div>
        </div>
      }
    >
      {footer}
      <div className="flex justify-center rounded-xl bg-slate-200/70 p-3 dark:bg-black/40">
        <div
          ref={paperRef}
          className="w-full max-w-[302px] overflow-hidden rounded-[3px] bg-white shadow-[0_18px_50px_-18px_rgba(0,0,0,0.65)]"
        >
          {children}
        </div>
      </div>
    </Modal>
  )
}
