import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from './cn'
import { renderIconNode, type IconProp } from './icon'

export type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  icon?: IconProp
  iconRight?: IconProp
  fullWidth?: boolean
}

const iconSize: Record<ButtonSize, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'border border-orange-400/40 bg-gradient-to-b from-orange-500 to-orange-600 text-white shadow-[0_10px_28px_-12px_rgba(249,115,22,0.85)] hover:from-orange-400 hover:to-orange-500 hover:shadow-[0_14px_34px_-12px_rgba(249,115,22,0.9)]',
  ghost:
    'border border-transparent bg-transparent text-fg/75 hover:bg-fg/[0.06] hover:text-fg dark:text-fg/70 dark:hover:bg-white/[0.06]',
  outline:
    'border border-line bg-surface/40 text-fg hover:border-orange-500/45 hover:bg-orange-500/[0.06] hover:text-orange-600 dark:hover:text-orange-300',
  danger:
    'border border-rose-400/40 bg-gradient-to-b from-rose-500 to-rose-600 text-white shadow-[0_10px_28px_-12px_rgba(244,63,94,0.8)] hover:from-rose-400 hover:to-rose-500',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-10 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-12 gap-2.5 rounded-xl px-6 text-base',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    iconRight,
    fullWidth = false,
    disabled,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium tracking-tight',
        'transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        variants[variant],
        sizes[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      ) : (
        icon && <span className="inline-flex shrink-0 items-center">{renderIconNode(icon, iconSize[size])}</span>
      )}
      {children}
      {iconRight && !loading && (
        <span className="inline-flex shrink-0 items-center">
          {renderIconNode(iconRight, iconSize[size])}
        </span>
      )}
    </button>
  )
})
