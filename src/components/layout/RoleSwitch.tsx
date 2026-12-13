import { useId } from 'react'
import { motion } from 'framer-motion'
import { Crown, UserRound } from 'lucide-react'
import type { Role } from '../../lib/types'

interface RoleSwitchProps {
  role: Role
  onChange: (role: Role) => void
  compact?: boolean
  className?: string
}

const roles: { value: Role; label: string; compactLabel: string; icon: typeof Crown }[] = [
  { value: 'owner', label: 'Owner', compactLabel: 'O', icon: Crown },
  { value: 'cashier', label: 'Cashier', compactLabel: 'C', icon: UserRound },
]

/**
 * Owner / Cashier pill switch. The active pill slides with framer-motion, and
 * switching roles is delegated to the shell so it can navigate + toast.
 */
export default function RoleSwitch({ role, onChange, compact = false, className }: RoleSwitchProps) {
  const rawId = useId()
  const layoutId = `shell-role-pill-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <div
      role="group"
      aria-label="Switch role"
      className={[
        'inline-flex items-center gap-0.5 rounded-full border border-line/80 bg-fg/[0.03] p-1 dark:border-white/10 dark:bg-white/[0.04]',
        compact ? '' : 'shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]',
        className ?? '',
      ].join(' ')}
    >
      {roles.map(({ value, label, compactLabel, icon: Icon }) => {
        const active = value === role
        return (
          <button
            key={value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(value)}
            title={active ? `${label} (current)` : `Switch to ${label}`}
            className={[
              'relative flex select-none items-center justify-center gap-1.5 rounded-full font-semibold transition-colors',
              compact ? 'h-7 w-8 text-[10px]' : 'h-7 px-3 text-[11px]',
              active ? 'text-white' : 'text-muted hover:text-fg dark:text-white/50 dark:hover:text-white/85',
            ].join(' ')}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-full bg-gradient-to-b from-orange-500 to-orange-600 shadow-[0_5px_16px_-7px_rgba(249,115,22,0.95)] ring-1 ring-inset ring-white/20"
              />
            )}
            <span className="relative z-10 flex items-center gap-1">
              <Icon size={compact ? 12 : 12.5} strokeWidth={2.2} />
              {compact ? <span className="tabular">{compactLabel}</span> : <span>{label}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
