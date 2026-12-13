import { useId, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from './cn'
import { useOverlay } from './useOverlay'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  size?: ModalSize
  /** Optional sticky footer rendered under the scrollable body. */
  footer?: ReactNode
  className?: string
  /** Hide the default close button in the header. */
  hideClose?: boolean
}

const sizeClass: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export function Modal({
  open,
  onClose,
  title,
  children,
  size = 'md',
  footer,
  className,
  hideClose = false,
}: ModalProps) {
  useOverlay(open, onClose)
  const titleId = useId()

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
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
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.9 }}
            className={cn(
              'relative flex max-h-[92dvh] w-full flex-col overflow-hidden border border-line/80 bg-surface text-fg shadow-lift',
              'rounded-t-2xl sm:max-h-[88dvh] sm:rounded-2xl',
              'dark:bg-[#12161f]',
              sizeClass[size],
              className,
            )}
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-orange-400/60 to-transparent"
            />
            {(title || !hideClose) && (
              <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
                {title ? (
                  <h2
                    id={titleId}
                    className="text-base font-semibold tracking-tight text-fg"
                  >
                    {title}
                  </h2>
                ) : (
                  <span />
                )}
                {!hideClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="-mr-1 -mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-fg/[0.06] hover:text-fg"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}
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
