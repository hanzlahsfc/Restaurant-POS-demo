import { AlertTriangle, Database, RefreshCw, X } from 'lucide-react'
import { Modal } from '../ui'
import { URDU_FONT } from './shellBridge'

interface ResetDemoDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
}

export default function ResetDemoDialog({ open, onClose, onConfirm }: ResetDemoDialogProps) {
  return (
    <Modal open={open} onClose={onClose} size="sm" title={undefined} hideClose>
      <div className="pt-1">
        <div className="flex items-start gap-3">
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-500">
            <AlertTriangle size={19} />
            <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold tracking-tight text-fg">Reset demo data?</h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted dark:text-white/45">
              This clears every order, shift and stock change stored on this device and restores the
              fresh seeded demo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-fg/[0.06] hover:text-fg"
          >
            <X size={15} />
          </button>
        </div>

        <div className="mt-4 space-y-2 rounded-xl border border-line/70 bg-fg/[0.02] p-3 dark:border-white/[0.06] dark:bg-white/[0.025]">
          {[
            { icon: Database, text: 'Orders, KOTs, shifts & drawer history' },
            { icon: RefreshCw, text: 'Menu, stock, tables and settings re-seeded' },
          ].map(({ icon: Icon, text }) => (
            <div key={text} className="flex items-center gap-2 text-[11.5px] text-fg/75 dark:text-white/55">
              <Icon size={13} className="shrink-0 text-orange-500 dark:text-orange-300" />
              {text}
            </div>
          ))}
          <div
            className="border-t border-line/60 pt-2 text-[11px] leading-[2] text-amber-600/90 dark:border-white/[0.05] dark:text-amber-300/70"
            style={{ fontFamily: URDU_FONT }}
            dir="rtl"
          >
            ڈیمو ڈیٹا دوبارہ ترتیب دیا جائے گا
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-line bg-surface/40 text-[12.5px] font-semibold text-fg transition-colors hover:bg-fg/[0.04] dark:border-white/10 dark:bg-white/[0.03] dark:text-white/80 dark:hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-400/40 bg-gradient-to-b from-rose-500 to-rose-600 text-[12.5px] font-semibold text-white shadow-[0_10px_28px_-12px_rgba(244,63,94,0.85)] transition-all hover:from-rose-400 hover:to-rose-500 active:scale-[0.98]"
          >
            <RefreshCw size={13} />
            Reset demo
          </button>
        </div>
      </div>
    </Modal>
  )
}
