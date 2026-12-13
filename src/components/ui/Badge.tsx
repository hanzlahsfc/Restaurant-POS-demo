import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from './cn'

export type BadgeTone = 'orange' | 'green' | 'red' | 'gray' | 'blue' | 'amber' | 'violet'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
  /** Render a small leading status dot. */
  dot?: boolean
  children?: ReactNode
}

const tones: Record<BadgeTone, string> = {
  orange:
    'border-orange-500/25 bg-orange-500/10 text-orange-600 dark:border-orange-400/25 dark:bg-orange-400/10 dark:text-orange-300',
  green:
    'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300',
  red: 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:border-rose-400/25 dark:bg-rose-400/10 dark:text-rose-300',
  gray: 'border-line bg-fg/[0.04] text-muted dark:bg-white/[0.05] dark:text-fg/60',
  blue: 'border-sky-500/25 bg-sky-500/10 text-sky-600 dark:border-sky-400/25 dark:bg-sky-400/10 dark:text-sky-300',
  amber:
    'border-amber-500/25 bg-amber-500/10 text-amber-600 dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300',
  violet:
    'border-violet-500/25 bg-violet-500/10 text-violet-600 dark:border-violet-400/25 dark:bg-violet-400/10 dark:text-violet-300',
}

const dotTones: Record<BadgeTone, string> = {
  orange: 'bg-orange-500',
  green: 'bg-emerald-500',
  red: 'bg-rose-500',
  gray: 'bg-slate-400',
  blue: 'bg-sky-500',
  amber: 'bg-amber-500',
  violet: 'bg-violet-500',
}

export function Badge({ tone = 'gray', dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5',
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', dotTones[tone])} />}
      {children}
    </span>
  )
}
