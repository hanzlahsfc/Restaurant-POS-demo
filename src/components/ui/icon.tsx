import { isValidElement, type ComponentType, type ReactNode } from 'react'

/**
 * Icon props are accepted in two shapes across the kit:
 *   icon={Banknote}            (a component — lucide icons are forwardRef objects)
 *   icon={<Banknote className="h-4 w-4" />}  (an element)
 * This helper normalises both so pages never have to think about it.
 */
export type IconProp = ReactNode | ComponentType<any>

function isComponentLike(value: unknown): boolean {
  if (typeof value === 'function') return true
  return (
    typeof value === 'object' &&
    value !== null &&
    '$$typeof' in (value as Record<string, unknown>)
  )
}

export function renderIconNode(icon: IconProp | undefined, className = 'h-4 w-4'): ReactNode {
  if (icon === undefined || icon === null || icon === false) return null
  if (isValidElement(icon)) return icon
  if (isComponentLike(icon)) {
    const Icon = icon as ComponentType<{ className?: string; size?: number | string }>
    return <Icon className={className} />
  }
  return icon as ReactNode
}
