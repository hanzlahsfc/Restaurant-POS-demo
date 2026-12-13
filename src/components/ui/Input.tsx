import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from './cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Optional leading adornment (usually a lucide icon). */
  icon?: ReactNode
  /** Optional trailing adornment, e.g. a unit label or clear button. */
  trailing?: ReactNode
  label?: string
  hint?: string
  invalid?: boolean
  wrapperClassName?: string
}

export const inputBaseClass =
  'h-10 w-full rounded-xl border border-line/80 bg-surface/60 px-3 text-sm text-fg shadow-inner shadow-black/[0.02] ' +
  'placeholder:text-muted/70 transition-colors ' +
  'hover:border-line focus:border-orange-500/60 focus:outline-none focus:ring-2 focus:ring-orange-500/20 ' +
  'disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/[0.035]'

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, wrapperClassName, icon, trailing, label, hint, invalid, id, ...props },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-muted"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            inputBaseClass,
            icon && 'pl-9',
            trailing && 'pr-10',
            invalid && 'border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/20',
            className,
          )}
          aria-invalid={invalid || undefined}
          {...props}
        />
        {trailing && (
          <span className="absolute inset-y-0 right-3 flex items-center text-xs text-muted">
            {trailing}
          </span>
        )}
      </div>
      {hint && (
        <p className={cn('mt-1.5 text-[11px]', invalid ? 'text-rose-500' : 'text-muted')}>{hint}</p>
      )}
    </div>
  )
})
