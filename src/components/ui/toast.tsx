import { useEffect, useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { create } from 'zustand'
import { cn } from './cn'

export type ToastTone = 'success' | 'error' | 'info' | 'warning' | 'default'

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

interface ToastState {
  items: ToastItem[]
  push: (item: ToastItem) => void
  dismiss: (id: number) => void
}

const useToastStore = create<ToastState>((set) => ({
  items: [],
  push: (item) => set((state) => ({ items: [...state.items, item].slice(-4) })),
  dismiss: (id) => set((state) => ({ items: state.items.filter((item) => item.id !== id) })),
}))

let counter = 0

/** Fire a toast. Auto-dismisses after ~3.4s; at most 4 are visible. */
export function toast(message: string, tone: ToastTone = 'default'): number {
  const id = ++counter
  useToastStore.getState().push({ id, message, tone })
  if (typeof window !== 'undefined') {
    window.setTimeout(() => useToastStore.getState().dismiss(id), 3400)
  }
  return id
}

const toneStyles: Record<ToastTone, { wrap: string; icon: ReactNode }> = {
  success: {
    wrap: 'border-emerald-500/30 bg-emerald-500/[0.08] dark:bg-emerald-500/10',
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />,
  },
  error: {
    wrap: 'border-rose-500/30 bg-rose-500/[0.08] dark:bg-rose-500/10',
    icon: <XCircle className="h-4 w-4 text-rose-500 dark:text-rose-400" />,
  },
  warning: {
    wrap: 'border-amber-500/30 bg-amber-500/[0.08] dark:bg-amber-500/10',
    icon: <AlertTriangle className="h-4 w-4 text-amber-500 dark:text-amber-400" />,
  },
  info: {
    wrap: 'border-sky-500/30 bg-sky-500/[0.08] dark:bg-sky-500/10',
    icon: <Info className="h-4 w-4 text-sky-500 dark:text-sky-400" />,
  },
  default: {
    wrap: 'border-orange-500/30 bg-orange-500/[0.07] dark:bg-orange-500/10',
    icon: <Info className="h-4 w-4 text-orange-500 dark:text-orange-400" />,
  },
}

function ToastCard({ item }: { item: ToastItem }) {
  const dismiss = useToastStore((state) => state.dismiss)
  const tone = toneStyles[item.tone] ?? toneStyles.default

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 24, scale: 0.97 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={cn(
        'pointer-events-auto flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-3 shadow-lift backdrop-blur-xl',
        'bg-surface/95 dark:bg-[#151a24]/95',
        tone.wrap,
      )}
      role="status"
    >
      <span className="mt-px shrink-0">{tone.icon}</span>
      <p className="flex-1 text-sm leading-snug text-fg">{item.message}</p>
      <button
        type="button"
        onClick={() => dismiss(item.id)}
        aria-label="Dismiss notification"
        className="-mr-1 -mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted transition hover:bg-fg/[0.06] hover:text-fg"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  )
}

/** Mount once near the app root. Renders toasts in a portal above everything. */
export function Toaster() {
  const items = useToastStore((state) => state.items)
  const regionId = useId()

  // No-op effect keeps this component client-only safe and avoids SSR mismatch.
  useEffect(() => {}, [])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      id={regionId}
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-[120] flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[22rem] sm:items-stretch"
    >
      <AnimatePresence initial={false}>
        {items.map((item) => (
          <ToastCard key={item.id} item={item} />
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}
