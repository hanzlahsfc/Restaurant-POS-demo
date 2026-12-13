import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from './cn'
import { inputBaseClass } from './Input'

export interface SelectOption {
  value: string
  label: ReactNode
  disabled?: boolean
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options?: SelectOption[]
  label?: string
  hint?: string
  invalid?: boolean
  wrapperClassName?: string
  /** Optional leading icon shown inside the field. */
  icon?: ReactNode
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, wrapperClassName, options, children, label, hint, invalid, icon, id, ...props },
  ref,
) {
  const autoId = useId()
  const selectId = id ?? autoId
  return (
    <div className={cn('w-full', wrapperClassName)}>
      {label && (
        <label
          htmlFor={selectId}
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
        <select
          ref={ref}
          id={selectId}
          className={cn(
            inputBaseClass,
            'cursor-pointer appearance-none pr-9',
            icon && 'pl-9',
            invalid && 'border-rose-500/60 focus:border-rose-500 focus:ring-rose-500/20',
            className,
          )}
          aria-invalid={invalid || undefined}
          {...props}
        >
          {options
            ? options.map((o) => (
                <option key={o.value} value={o.value} disabled={o.disabled}>
                  {o.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        />
      </div>
      {hint && (
        <p className={cn('mt-1.5 text-[11px]', invalid ? 'text-rose-500' : 'text-muted')}>{hint}</p>
      )}
    </div>
  )
})
