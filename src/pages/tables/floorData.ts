/**
 * Live floor data for the Tables page.
 *
 * Reads the shared persisted store, keeps open dine-in orders indexed by table
 * and ticks a clock so elapsed times and "running" totals stay fresh.
 */

import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../../lib/store'
import type { DiningTable, Kot, Order } from '../../lib/types'
import {
  AREA_ORDER,
  type AreaSummary,
  type FloorSummary,
  type TableArea,
} from './floorTypes'

/** Re-renders on an interval; used for elapsed-time badges. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

export function elapsedMinutes(iso: string, now: number): number {
  const started = new Date(iso).getTime()
  if (!Number.isFinite(started)) return 0
  return Math.max(0, Math.floor((now - started) / 60_000))
}

export function formatElapsed(minutes: number): string {
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours}h` : `${hours}h ${String(rest).padStart(2, '0')}m`
}

export type ElapsedTone = 'fresh' | 'warm' | 'hot'

export function elapsedTone(minutes: number): ElapsedTone {
  if (minutes >= 120) return 'hot'
  if (minutes >= 60) return 'warm'
  return 'fresh'
}

export const ELAPSED_CLASS: Record<ElapsedTone, string> = {
  fresh: 'text-emerald-600 dark:text-emerald-400',
  warm: 'text-amber-600 dark:text-amber-400',
  hot: 'text-rose-600 dark:text-rose-400',
}

export function latestKot(order: Order | undefined): Kot | undefined {
  if (!order || order.kots.length === 0) return undefined
  return order.kots[order.kots.length - 1]
}

export function readyKots(order: Order | undefined): Kot[] {
  if (!order) return []
  return order.kots.filter((kot) => kot.status === 'ready')
}

export function hasReadyKot(order: Order | undefined): boolean {
  return readyKots(order).length > 0
}

export function kotCount(order: Order | undefined): number {
  return order ? order.kots.length : 0
}

export function unitCount(order: Order | undefined): number {
  if (!order) return 0
  return order.lines.reduce((sum, line) => sum + line.qty, 0)
}

export function sortTables(tables: DiningTable[]): DiningTable[] {
  return [...tables].sort((a, b) => {
    const areaDelta = AREA_ORDER.indexOf(a.area) - AREA_ORDER.indexOf(b.area)
    if (areaDelta !== 0) return areaDelta
    return a.name.localeCompare(b.name, 'en', { numeric: true })
  })
}

function tableOrderMap(orders: Order[]): Map<string, Order> {
  const open = orders
    .filter((order) => order.status === 'open' && order.type === 'dine-in' && !!order.tableId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const map = new Map<string, Order>()
  for (const order of open) {
    if (order.tableId && !map.has(order.tableId)) map.set(order.tableId, order)
  }
  return map
}

export interface FloorData {
  tables: DiningTable[]
  orders: Order[]
  byTable: Map<string, Order>
  areas: AreaSummary[]
  totals: FloorSummary
}

export function useFloorData(): FloorData {
  const tables = useStore((s) => s.tables)
  const orders = useStore((s) => s.orders)

  return useMemo(() => {
    const byTable = tableOrderMap(orders)
    const sorted = sortTables(tables)

    const areas: AreaSummary[] = AREA_ORDER.map((area) => {
      const areaTables = sorted.filter((table) => table.area === area)
      let occupied = 0
      let running = 0
      let guests = 0
      let ready = 0

      for (const table of areaTables) {
        const order = byTable.get(table.id)
        if (!order) continue
        occupied += 1
        running += order.total
        guests += order.guests ?? 0
        if (hasReadyKot(order)) ready += 1
      }

      return {
        area,
        tables: areaTables,
        occupied,
        free: areaTables.length - occupied,
        running,
        guests,
        ready,
        seats: areaTables.reduce((sum, table) => sum + table.seats, 0),
      }
    })

    const totals: FloorSummary = {
      tables: sorted.length,
      occupied: areas.reduce((sum, area) => sum + area.occupied, 0),
      free: areas.reduce((sum, area) => sum + area.free, 0),
      running: areas.reduce((sum, area) => sum + area.running, 0),
      guests: areas.reduce((sum, area) => sum + area.guests, 0),
      ready: areas.reduce((sum, area) => sum + area.ready, 0),
      kots: [...byTable.values()].reduce((sum, order) => sum + order.kots.length, 0),
      seats: sorted.reduce((sum, table) => sum + table.seats, 0),
    }

    return { tables: sorted, orders, byTable, areas, totals }
  }, [tables, orders])
}

/** Area label for a table id — handy in the move-table picker. */
export function areaForTable(tables: DiningTable[], tableId: string | undefined): TableArea | undefined {
  if (!tableId) return undefined
  return tables.find((table) => table.id === tableId)?.area
}
