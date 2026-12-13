/**
 * Dark-backdrop print preview with a paper-like page and Print / Close.
 * Self-contained (framer-motion only) so it never depends on the UI kit.
 */

import { isValidElement, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactElement, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, Printer, X } from 'lucide-react'
import { printNode } from './printNode'
import type { PrintSize } from './types'

export interface PrintPreviewModalProps {
  open: boolean
  onClose: () => void
  /** Heading above the paper. */
  title?: ReactNode
  /** The receipt / ticket / report element to preview and print. */
  node?: ReactElement
  /** Fallback document when `node` is omitted (children-style usage). */
  children?: ReactNode
  size?: PrintSize
}

const PAPER_WIDTH_PX: Record<PrintSize, number> = { '80mm': 302, A4: 794 }
const PAPER_LABEL: Record<PrintSize, string> = { '80mm': 'Thermal · 80mm', A4: 'A4 report' }

export function PrintPreviewModal({
  open,
  onClose,
  title = 'Print preview',
  node,
  children,
  size = '80mm',
}: PrintPreviewModalProps) {
  const [busy, setBusy] = useState(false)
  const [scale, setScale] = useState(1)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Esc closes, body scroll locks while the modal is open.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  // Fit the paper on phones: scale the preview only, never the printed output.
  useEffect(() => {
    if (!open) return
    const host = scrollRef.current
    if (!host) return
    const measure = () => {
      const available = host.clientWidth - 32
      const width = PAPER_WIDTH_PX[size]
      setScale(Math.max(0.3, Math.min(1, available / width)))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(host)
    return () => observer.disconnect()
  }, [open, size])

  // Prefer the explicit `node`; otherwise fall back to a single child element.
  const printTarget = node ?? (isValidElement(children) ? children : undefined)
  const content = node ?? children
  const label = typeof title === 'string' ? title : 'Print preview'

  const handlePrint = async () => {
    if (busy || !printTarget) return
    setBusy(true)
    try {
      await printNode(printTarget, size)
    } finally {
      window.setTimeout(() => setBusy(false), 900)
    }
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm dark:bg-black/80"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) onClose()
            }}
          />

          <motion.div
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-label={label}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.9 }}
            className="relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-white/10 bg-[#12161f] text-slate-100 shadow-2xl sm:max-h-[90dvh] sm:max-w-3xl sm:rounded-2xl"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-orange-400/70 to-transparent"
            />

            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
                    <Printer className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold tracking-tight text-white">{title}</h2>
                    <p className="truncate text-[11px] text-slate-400">
                      {PAPER_LABEL[size]} · preview only
                    </p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close preview"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Paper stage */}
            <div
              ref={scrollRef}
              className="relative flex-1 overflow-y-auto px-4 py-6"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.07) 1px, transparent 0)',
                backgroundSize: '16px 16px',
              }}
            >
              <div className="flex justify-center">
                <div style={{ zoom: scale } as CSSProperties}>
                  <div
                    className="relative overflow-hidden rounded-[3px] bg-white shadow-[0_28px_70px_-18px_rgba(0,0,0,0.85)] ring-1 ring-black/40"
                    style={{ width: size === 'A4' ? '210mm' : '80mm' }}
                  >
                    <div
                      aria-hidden
                      className="h-1.5 w-full"
                      style={{
                        background:
                          'repeating-linear-gradient(90deg,#e5e7eb 0 6px,#f9fafb 6px 12px)',
                      }}
                    />
                    <div style={{ transform: 'translateZ(0)' }}>{content}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex flex-col gap-2 border-t border-white/10 bg-white/[0.02] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="order-2 text-[11px] leading-snug text-slate-400 sm:order-1">
                Use your browser dialog to pick the printer or “Save as PDF”.
              </p>
              <div className="order-1 flex items-center gap-2 sm:order-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-lg border border-white/10 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10 sm:flex-none"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={busy}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-orange-500/20 transition hover:bg-orange-400 disabled:cursor-wait disabled:opacity-70 sm:flex-none"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Printer className="h-4 w-4" />
                  )}
                  {busy ? 'Opening…' : 'Print'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export default PrintPreviewModal
