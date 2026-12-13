/**
 * Local UI primitives for the Menu page — Agent 16.
 * The shared ui kit (Agent 11) is authored in parallel; these are self-contained
 * fallbacks with the same warm-BBQ visual language so the page never blocks.
 */

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import clsx from 'clsx'

/* ------------------------------------------------------------------ */
/* Button                                                              */
/* ------------------------------------------------------------------ */

type Variant = 'primary' | 'ghost' | 'outline' | 'danger' | 'subtle'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-[0_10px_30px_-12px_rgba(249,115,22,0.75)] hover:from-orange-400 hover:to-amber-400',
  ghost: 'text-muted hover:text-fg hover:bg-fg/[0.06]',
  outline: 'border border-line/90 bg-surface/60 text-fg hover:border-orange-500/50 hover:bg-orange-500/[0.06]',
  danger: 'bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25',
  subtle: 'bg-fg/[0.06] text-fg hover:bg-fg/[0.1]',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-5 text-sm gap-2 rounded-xl',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={clsx(
        'inline-flex select-none items-center justify-center font-semibold transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Badge                                                               */
/* ------------------------------------------------------------------ */

export function Badge({
  children,
  tone = 'gray',
  className,
}: {
  children: ReactNode
  tone?: 'orange' | 'green' | 'red' | 'gray' | 'amber' | 'blue'
  className?: string
}) {
  const tones: Record<string, string> = {
    orange: 'bg-orange-500/12 text-orange-300 border-orange-500/25',
    green: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
    red: 'bg-rose-500/12 text-rose-300 border-rose-500/25',
    gray: 'bg-fg/[0.06] text-muted border-line/80',
    amber: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
    blue: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
  }
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Toggle                                                              */
/* ------------------------------------------------------------------ */

export function Toggle({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
  label?: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label || 'Toggle'}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200',
        checked
          ? 'border-emerald-400/40 bg-emerald-500/80 shadow-[0_0_18px_-4px_rgba(16,185,129,0.8)]'
          : 'border-line bg-fg/[0.08]',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      )}
    >
      <span
        className={clsx(
          'inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow transition-transform duration-200',
          checked ? 'translate-x-[22px]' : 'translate-x-[3px]',
        )}
      />
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Field / Input / Select                                              */
/* ------------------------------------------------------------------ */

export function Field({
  label,
  hint,
  children,
  className,
  urdu,
}: {
  label: string
  hint?: ReactNode
  children: ReactNode
  className?: string
  urdu?: string
}) {
  return (
    <label className={clsx('block', className)}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</span>
        {urdu ? (
          <span className="font-urdu text-sm text-muted/80" dir="rtl">
            {urdu}
          </span>
        ) : null}
      </span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-muted">{hint}</span> : null}
    </label>
  )
}

export const inputClass =
  'h-10 w-full rounded-xl border border-line/90 bg-canvas/60 px-3 text-sm text-fg placeholder:text-muted/60 outline-none transition-colors focus:border-orange-500/60 focus:bg-canvas/80'

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(inputClass, props.className)} />
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={clsx(inputClass, 'appearance-none bg-[length:14px] pr-8', props.className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 10px center',
      }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  urdu,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  urdu?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (typeof document === 'undefined') return null

  const widths = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  }

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className={clsx(
              'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line/90 bg-elevated shadow-lift sm:rounded-2xl',
              widths[size],
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h3 className="truncate text-base font-semibold text-fg">{title}</h3>
                  {urdu ? (
                    <span className="font-urdu text-base text-orange-300/90" dir="rtl">
                      {urdu}
                    </span>
                  ) : null}
                </div>
                {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-lg p-1.5 text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
              >
                <X size={18} />
              </button>
            </div>
            <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer ? <div className="border-t border-line/70 bg-canvas/40 px-5 py-3.5">{footer}</div> : null}
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}

/* ------------------------------------------------------------------ */
/* Tiny local toast                                                    */
/* ------------------------------------------------------------------ */

type ToastTone = 'success' | 'error' | 'info'
let toastTimer: number | undefined
let toastSetter: ((msg: { text: string; tone: ToastTone } | null) => void) | null = null

export function toast(text: string, tone: ToastTone = 'success') {
  toastSetter?.({ text, tone })
  if (toastTimer) window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toastSetter?.(null), 2600)
}

const toastTones: Record<ToastTone, string> = {
  success: 'border-emerald-500/30 bg-[#0f1a12]/95 text-emerald-100',
  error: 'border-rose-500/35 bg-[#1d0d10]/95 text-rose-100',
  info: 'border-orange-500/30 bg-[#1a1208]/95 text-orange-100',
}

export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; tone: ToastTone } | null>(null)
  useEffect(() => {
    toastSetter = setMsg
    return () => {
      toastSetter = null
    }
  }, [])
  return createPortal(
    <AnimatePresence>
      {msg ? (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          className={clsx(
            'fixed bottom-24 left-1/2 z-[120] -translate-x-1/2 rounded-full border px-4 py-2 text-sm font-medium shadow-lift backdrop-blur sm:bottom-8',
            toastTones[msg.tone],
          )}
        >
          {msg.text}
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
