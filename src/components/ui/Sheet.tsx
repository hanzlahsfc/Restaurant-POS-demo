import { useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from './cn'
import { useOverlay } from './useOverlay'

export type SheetSide = 'right' | 'bottom'

export interface SheetProps {
  open: boolean
  onClose: () => void
  side?: SheetSide
  title?: ReactNode
  children: ReactNode
  /** Extra classes for the sliding panel. */
  className?: string
  footer?: ReactNode
}

const slideVariants = {
  right: {
    initial: { x: '100%' },
    animate: { x: 0 },
    exit: { x: '100%' },
  },
  bottom: {
    initial: { y: '100%' },
    animate: { y: 0 },
    exit: { y: '100%' },
  },
} as const

export function Sheet({ open, onClose, side = 'right', title, children, className, footer }: SheetProps) {
  useOverlay(open, onClose)
  const titleId = useId()
  const variant = slideVariants[side]

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100]">
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm dark:bg-black/70"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) onClose()
            }}
          />
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            initial={variant.initial}
            animate={variant.animate}
            exit={variant.exit}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            className={cn(
              'absolute flex flex-col border-line/80 bg-surface text-fg shadow-lift dark:bg-[#12161f]',
              side === 'right'
                ? 'inset-y-0 right-0 w-full max-w-md border-l sm:max-w-lg'
                : 'inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl border-t',
              className,
            )}
          >
            {side === 'bottom' && (
              <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-line" aria-hidden />
            )}
            <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
              {title ? (
                <h2 id={titleId} className="text-base font-semibold tracking-tight text-fg">
                  {title}
                </h2>
              ) : (
                <span />
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-fg/[0.06] hover:text-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer && (
              <div className="border-t border-line/70 bg-fg/[0.015] px-5 py-3.5 dark:bg-white/[0.02]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
