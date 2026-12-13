import type {
  HTMLAttributes,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react'
import { cn } from './cn'

export type CellAlign = 'left' | 'center' | 'right'

const alignClass: Record<CellAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

/* ------------------------------------------------------------------ */
/* Optional wrappers — pages can use plain <table> with Th/Td too.     */
/* ------------------------------------------------------------------ */

export function Table({ className, ...props }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn('w-full border-collapse text-sm', className)} {...props} />
    </div>
  )
}

export function THead({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={cn('border-b border-line/80 bg-fg/[0.025] dark:bg-white/[0.025]', className)}
      {...props}
    />
  )
}

export function TBody({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-line/60', className)} {...props} />
}

export function Tr({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn('transition-colors hover:bg-fg/[0.025] dark:hover:bg-white/[0.03]', className)}
      {...props}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Required contract primitives                                        */
/* ------------------------------------------------------------------ */

export interface ThProps extends ThHTMLAttributes<HTMLTableCellElement> {
  align?: CellAlign
}

/** Table header cell — uppercase micro-label styling. */
export function Th({ align = 'left', className, children, ...props }: ThProps) {
  return (
    <th
      scope="col"
      className={cn(
        'whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-muted',
        alignClass[align],
        className,
      )}
      {...props}
    >
      {children}
    </th>
  )
}

export interface TdProps extends TdHTMLAttributes<HTMLTableCellElement> {
  align?: CellAlign
  /** Muted secondary styling for supporting values. */
  muted?: boolean
}

/** Table body cell. */
export function Td({ align = 'left', muted = false, className, children, ...props }: TdProps) {
  return (
    <td
      className={cn(
        'px-3 py-3 align-middle',
        muted ? 'text-muted' : 'text-fg',
        alignClass[align],
        className,
      )}
      {...props}
    >
      {children}
    </td>
  )
}
