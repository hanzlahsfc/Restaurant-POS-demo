import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from './cn'
import { Card } from './Card'

export interface ChartCardProps {
  title: ReactNode
  subtitle?: ReactNode
  action?: ReactNode
  children: ReactNode
  /** Stagger delay in seconds for the entrance animation. */
  delay?: number
  className?: string
  bodyClassName?: string
}

/**
 * Chart container with a staggered fade-up entrance. Pass increasing
 * `delay` values to siblings to create the dashboard cascade.
 */
export function ChartCard({
  title,
  subtitle,
  action,
  children,
  delay = 0,
  className,
  bodyClassName,
}: ChartCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={cn('min-w-0', className)}
    >
      <Card flush className="flex h-full flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-4 sm:px-5">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-fg">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
        <div className={cn('min-h-0 flex-1 px-2 pb-3 pt-1 sm:px-3', bodyClassName)}>{children}</div>
      </Card>
    </motion.div>
  )
}
