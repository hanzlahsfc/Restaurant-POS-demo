import { useId, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from './cn'

export interface TabItem {
  id: string
  label: ReactNode
}

export interface TabsProps {
  tabs: TabItem[]
  value: string
  /**
   * Deliberately permissive so `onChange={setTab}` works with union-typed
   * state (`useState<'a' | 'b'>`) as well as plain string state.
   */
  onChange: (id: any) => void
  className?: string
}

/** Animated underline tabs with a sliding ember indicator. */
export function Tabs({ tabs, value, onChange, className }: TabsProps) {
  const rawId = useId()
  const layoutId = `tab-underline-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <div
      role="tablist"
      className={cn(
        'no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-line/70',
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = tab.id === value
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={cn(
              'relative shrink-0 whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors',
              active ? 'text-fg' : 'text-muted hover:text-fg/80',
            )}
          >
            {tab.label}
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-400"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}
