import type { ReactNode } from 'react'
import { cn } from './cn'
import { renderIconNode, type IconProp } from './icon'

export interface EmptyStateProps {
  icon?: IconProp
  title: string
  text?: ReactNode
  action?: ReactNode
  className?: string
}

export function EmptyState({ icon, title, text, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line/80 bg-surface/40 px-6 py-12 text-center',
        className,
      )}
    >
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500/15 to-amber-500/5 text-orange-500 ring-1 ring-orange-500/20 dark:text-orange-400">
          {renderIconNode(icon, 'h-6 w-6')}
        </div>
      )}
      <p className="text-sm font-semibold text-fg">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
