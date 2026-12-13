import { forwardRef, type HTMLAttributes } from 'react'
import { cn } from './cn'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds the warm ember halo used for hero / active cards. */
  glow?: boolean
  /** Lifts the card slightly on hover — handy for clickable cards. */
  hover?: boolean
  /** Remove default padding when the card manages its own layout. */
  flush?: boolean
}

/**
 * The base surface of the whole app: glassy, rounded, hairline border.
 * Uses the semantic colour tokens so it flips with dark / light mode.
 */
export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, children, glow = false, hover = false, flush = false, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'relative rounded-2xl border border-line/70 bg-surface/80 shadow-soft backdrop-blur-xl',
        'dark:bg-surface/60 dark:shadow-[0_18px_50px_-24px_rgba(0,0,0,0.85)]',
        !flush && 'p-4 sm:p-5',
        hover &&
          'transition duration-200 hover:-translate-y-0.5 hover:border-orange-500/30 hover:shadow-lift',
        glow &&
          'border-orange-500/25 shadow-[0_0_0_1px_rgba(249,115,22,0.08),0_20px_60px_-28px_rgba(249,115,22,0.55)]',
        className,
      )}
      {...props}
    >
      {glow && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-6 -top-px h-px bg-gradient-to-r from-transparent via-orange-400/70 to-transparent"
        />
      )}
      {children}
    </div>
  )
})
