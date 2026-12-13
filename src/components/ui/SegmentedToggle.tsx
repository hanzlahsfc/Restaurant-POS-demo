import { useId, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from './cn'

export interface SegmentedOption {
  value: string
  label: ReactNode
}

export interface SegmentedToggleProps {
  options: SegmentedOption[]
  value: string
  /** Permissive on purpose — accepts `setState` for union-typed values. */
  onChange: (value: any) => void
  className?: string
  size?: 'sm' | 'md'
}

/**
 * Pill-style segmented control. The active pill is a single shared element
 * animated with framer-motion layoutId, so it slides between options.
 */
export function SegmentedToggle({
  options,
  value,
  onChange,
  className,
  size = 'md',
}: SegmentedToggleProps) {
  const rawId = useId()
  const layoutId = `segment-pill-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <div
      className={cn(
        'inline-flex w-full items-center gap-1 rounded-full border border-line/70 bg-surface/60 p-1 dark:bg-white/[0.035]',
        className,
      )}
      role="group"
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative flex-1 select-none whitespace-nowrap rounded-full text-center font-medium transition-colors',
              size === 'sm' ? 'px-3 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs sm:text-sm',
              active ? 'text-white' : 'text-muted hover:text-fg',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-full bg-gradient-to-b from-orange-500 to-orange-600 shadow-[0_6px_18px_-8px_rgba(249,115,22,0.9)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
              {option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
