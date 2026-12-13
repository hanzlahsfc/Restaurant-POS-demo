import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ArrowUpRight, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, cn } from '../../components/ui'
import { useAnimateOnce } from './useAnimateOnce'

export const NASTALIQ = "'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', serif"

/** Re-render on a gentle cadence so the greeting, clock and "live" lists stay current. */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

/** Urdu line with a Nastaliq stack, right-to-left. */
export function Urdu({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span dir="rtl" lang="ur" style={{ fontFamily: NASTALIQ }} className={cn('leading-[2]', className)}>
      {children}
    </span>
  )
}

export function LiveDot({ label = 'Live', className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-300',
        className,
      )}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,0.55)]" />
      </span>
      {label}
    </span>
  )
}

type Accent = 'orange' | 'green' | 'amber' | 'blue' | 'rose' | 'violet'

const accentChip: Record<Accent, string> = {
  orange: 'bg-orange-500/12 text-orange-500 ring-1 ring-orange-500/20 dark:text-orange-300',
  green: 'bg-emerald-500/12 text-emerald-500 ring-1 ring-emerald-500/20 dark:text-emerald-300',
  amber: 'bg-amber-500/12 text-amber-500 ring-1 ring-amber-500/20 dark:text-amber-300',
  blue: 'bg-sky-500/12 text-sky-500 ring-1 ring-sky-500/20 dark:text-sky-300',
  rose: 'bg-rose-500/12 text-rose-500 ring-1 ring-rose-500/20 dark:text-rose-300',
  violet: 'bg-violet-500/12 text-violet-500 ring-1 ring-violet-500/20 dark:text-violet-300',
}

export interface PanelProps {
  title: ReactNode
  subtitle?: ReactNode
  icon?: LucideIcon
  accent?: Accent
  action?: ReactNode
  delay?: number
  className?: string
  bodyClassName?: string
  children: ReactNode
}

/**
 * Glass panel with a staggered fade-up entrance — the dashboard cascade is
 * just an increasing `delay` passed down the column order.
 */
export function Panel({
  title,
  subtitle,
  icon: Icon,
  accent = 'orange',
  action,
  delay = 0,
  className,
  bodyClassName,
  children,
}: PanelProps) {
  const animate = useAnimateOnce('dashboard')
  return (
    <motion.div
      initial={animate ? { opacity: 0, y: 18 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn('min-w-0', className)}
    >
      <Card flush className="group flex h-full flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            {Icon && (
              <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', accentChip[accent])}>
                <Icon className="h-4 w-4" />
              </span>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold tracking-tight text-fg">{title}</h3>
              {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
        <div className={cn('min-h-0 flex-1 px-4 pb-4 pt-1 sm:px-5', bodyClassName)}>{children}</div>
      </Card>
    </motion.div>
  )
}

/** Tiny "View all →" link used in panel headers. */
export function MoreLink({ to, label = 'View all' }: { to: string; label?: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 rounded-full px-1.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:text-orange-500"
    >
      {label}
      <ArrowUpRight className="h-3.5 w-3.5" />
    </Link>
  )
}

/** Slim progress track (stock levels, share-of-sales). */
export function MiniBar({
  value,
  className,
  barClassName,
}: {
  /** 0–100 */
  value: number
  className?: string
  barClassName?: string
}) {
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-fg/[0.07] dark:bg-white/[0.07]', className)}>
      <div
        className={cn('h-full rounded-full bg-gradient-to-r from-orange-500 to-amber-400', barClassName)}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  )
}

/** Empty slot copy for side lists. */
export function ListEmpty({ text }: { text: string }) {
  return (
    <div className="flex h-full min-h-[86px] items-center justify-center rounded-xl border border-dashed border-line/80 px-3 py-4 text-center text-xs text-muted">
      {text}
    </div>
  )
}

/** Ring / chip showing an icon in a warm surface. */
export function IconChip({
  icon: Icon,
  tone = 'orange',
  className,
}: {
  icon: LucideIcon
  tone?: Accent
  className?: string
}) {
  return (
    <span className={cn('flex h-7 w-7 items-center justify-center rounded-lg', accentChip[tone], className)}>
      <Icon className="h-3.5 w-3.5" />
    </span>
  )
}
