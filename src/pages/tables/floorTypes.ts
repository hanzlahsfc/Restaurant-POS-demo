/**
 * Floor-view types and area metadata.
 *
 * The domain types are re-exported from the shared contract so the Tables page
 * stays structurally identical to the store while keeping the floor UI
 * self-contained.
 */

import type { DiningTable, Order } from '../../lib/types'

export type TableArea = 'Main Hall' | 'Family Hall' | 'Outdoor'

export type AreaIcon = 'hall' | 'family' | 'outdoor'

export interface AreaMeta {
  urdu: string
  blurb: string
  icon: AreaIcon
  /** Tailwind classes for the area icon chip. */
  chip: string
  /** Extra classes applied to the area section shell. */
  shell: string
}

export const AREA_ORDER: TableArea[] = ['Main Hall', 'Family Hall', 'Outdoor']

export const AREA_META: Record<TableArea, AreaMeta> = {
  'Main Hall': {
    urdu: 'مین ہال',
    blurb: 'Ground floor · walk-ins & regulars',
    icon: 'hall',
    chip: 'bg-orange-500/12 text-orange-500 ring-orange-500/20 dark:text-orange-300',
    shell: 'border-line/70',
  },
  'Family Hall': {
    urdu: 'فیملی ہال',
    blurb: 'Private family seating · curtained booths',
    icon: 'family',
    chip: 'bg-amber-500/15 text-amber-600 ring-amber-500/30 dark:text-amber-300',
    shell: 'border-amber-500/30 bg-amber-500/[0.035] dark:bg-amber-500/[0.045]',
  },
  Outdoor: {
    urdu: 'آؤٹ ڈور',
    blurb: 'Open-air courtyard · charpai seating',
    icon: 'outdoor',
    chip: 'bg-emerald-500/12 text-emerald-600 ring-emerald-500/20 dark:text-emerald-300',
    shell: 'border-line/70',
  },
}

export interface TableWithOrder {
  table: DiningTable
  order?: Order
}

export interface AreaSummary {
  area: TableArea
  tables: DiningTable[]
  occupied: number
  free: number
  running: number
  guests: number
  ready: number
  seats: number
}

export interface FloorSummary {
  tables: number
  occupied: number
  free: number
  running: number
  guests: number
  ready: number
  kots: number
  seats: number
}

export function isTableArea(value: unknown): value is TableArea {
  return value === 'Main Hall' || value === 'Family Hall' || value === 'Outdoor'
}
