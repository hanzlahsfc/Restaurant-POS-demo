/**
 * Delivery data adapter (Agent 8).
 *
 * Thin seam between the Delivery page and the shared zustand store
 * (src/lib/store.ts). Types are re-exported from src/lib/types so the page
 * keeps a single import surface.
 */

import { useStore } from '../../lib/store'
import type {
  Customer,
  DeliveryStatus,
  Kot,
  Order,
  OrderLine,
  Payment,
  Rider,
} from '../../lib/types'
import type { DemoData } from '../../lib/types'

export type { Customer, DeliveryStatus, Kot, Order, OrderLine, Payment, Rider }

export interface DeliveryDataset {
  riders: Rider[]
  orders: Order[]
}

export interface DeliveryActions {
  setDeliveryStatus: (orderId: string, status: DeliveryStatus, riderId?: string) => void
  assignRider: (orderId: string, riderId: string) => void
}

export type DeliveryData = DeliveryDataset & DeliveryActions

/**
 * Hook consumed by DeliveryPage. Selects narrow slices so the page only
 * re-renders when riders or orders actually change.
 */
export function useDeliveryData(): DeliveryData {
  const riders = useStore((s) => s.riders)
  const orders = useStore((s) => s.orders)
  const setDeliveryStatus = useStore((s) => s.setDeliveryStatus)
  const updateOrder = useStore((s) => s.updateOrder)

  return {
    riders,
    orders,
    setDeliveryStatus,
    assignRider: (orderId, riderId) => updateOrder(orderId, { riderId }),
  }
}

/** Snapshot of the demo data for the 80mm print documents. */
export function getDeliveryPrintData(): DemoData {
  return useStore.getState()
}
