/**
 * "Open drawer" dialog — every manual open needs a reason (audited).
 */

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, DoorOpen, Info, Unlock } from 'lucide-react'
import { Badge, Button, Input, Modal, toast } from '../../components/ui'
import { useStore } from '../../lib/store'

const REASONS = [
  'Change float top-up',
  'Cash drop to safe',
  'Large note change',
  'Petty cash',
  'Customer requested',
] as const

export interface OpenDrawerModalProps {
  open: boolean
  onClose: () => void
  shiftId?: string
}

export function OpenDrawerModal({ open, onClose, shiftId }: OpenDrawerModalProps) {
  const openDrawer = useStore((s) => s.openDrawer)
  const [reason, setReason] = useState<string>(REASONS[0])
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open) return
    setReason(REASONS[0])
    setNote('')
  }, [open])

  const submit = () => {
    const trimmed = note.trim()
    openDrawer(trimmed ? `${reason} — ${trimmed}` : reason)
    toast('Drawer opened · logged with reason', 'info')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Open cash drawer"
      size="md"
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="hidden text-[10px] text-muted sm:block">
            Logged against shift <span className="font-mono text-fg/80">{shiftId ? shiftId.slice(-6).toUpperCase() : '—'}</span>
          </p>
          <div className="ml-auto flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={submit} icon={<Unlock className="h-4 w-4" />}>
              Open drawer
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3">
          <motion.span
            animate={{ rotate: [0, -8, 6, 0] }}
            transition={{ duration: 0.6, repeat: 1 }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300"
          >
            <DoorOpen className="h-5 w-5" />
          </motion.span>
          <div>
            <p className="text-sm font-semibold text-fg">The drawer will pop open</p>
            <p className="text-xs text-muted">Pick the closest reason — it is saved to the audit trail.</p>
          </div>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Reason</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {REASONS.map((item) => {
              const active = reason === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setReason(item)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                    active
                      ? 'border-orange-500/50 bg-orange-500/[0.08] text-fg shadow-[0_0_0_1px_rgba(249,115,22,0.12)]'
                      : 'border-line/80 text-muted hover:border-orange-500/30 hover:text-fg'
                  }`}
                >
                  <span className="font-medium">{item}</span>
                  {active && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-orange-500 text-white">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        <Input
          label="Note (optional)"
          placeholder="e.g. Rs 5,000 note for change"
          value={note}
          maxLength={80}
          onChange={(event) => setNote(event.target.value)}
          hint="Free text is appended to the reason in the drawer log."
        />

        <div className="flex items-start gap-2 rounded-lg border border-line/70 bg-fg/[0.02] p-2.5 text-[10px] leading-relaxed text-muted dark:bg-white/[0.02]">
          <Info className="mt-0.5 h-3 w-3 shrink-0 text-sky-500" />
          No cash movement is recorded by a manual open — only the open itself.
          <Badge tone="gray" className="ml-auto shrink-0">PKR</Badge>
        </div>
      </div>
    </Modal>
  )
}
