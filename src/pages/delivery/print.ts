/**
 * 80mm print helpers for the Delivery page (Agent 8).
 *
 * Delegates the actual documents to the shared print layer (Agent 13):
 * <KotTicket/> and <Receipt80/> rendered into a hidden iframe via printNode.
 */

import { createElement } from 'react'
import { KotTicket, Receipt80, printNode } from '../../print'
import type { Order, Rider } from './deliveryData'
import { getDeliveryPrintData } from './deliveryData'

function withRiders(riders: Rider[]) {
  const data = getDeliveryPrintData()
  return riders.length ? { ...data, riders } : data
}

/** Print the latest kitchen ticket for a delivery order (no prices). */
export function printDeliveryKot(order: Order, riders: Rider[]) {
  const kot = order.kots.length ? order.kots[order.kots.length - 1] : undefined
  void printNode(
    createElement(KotTicket, {
      order,
      kot,
      data: withRiders(riders),
      copyLabel: 'Delivery Copy',
    }),
    '80mm',
  )
}

/** Print the customer receipt, including rider and COD payment state. */
export function printDeliveryReceipt(order: Order, riders: Rider[]) {
  void printNode(
    createElement(Receipt80, {
      order,
      data: withRiders(riders),
    }),
    '80mm',
  )
}
