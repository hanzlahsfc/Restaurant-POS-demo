/**
 * Public surface of the print layer (Agent 13).
 *
 * Receipt80 / KotTicket / ShiftReport80 are pure inline-styled 80mm
 * documents; printNode renders any element into a hidden iframe; and
 * PrintPreviewModal shows the paper on a dark backdrop before printing.
 */

export { Receipt80 } from './Receipt80'
export type { Receipt80Props } from './Receipt80'

export { KotTicket } from './KotTicket'
export type { KotTicketProps } from './KotTicket'

export { ShiftReport80 } from './ShiftReport80'
export type { ShiftReport80Props } from './ShiftReport80'

export { printNode } from './printNode'
export type { PrintSize } from './printNode'

export { PrintPreviewModal } from './PrintPreviewModal'
export type { PrintPreviewModalProps } from './PrintPreviewModal'

export { Barcode } from './Barcode'
export type { BarcodeProps } from './Barcode'

export type {
  PrintCustomer,
  PrintData,
  PrintDrawerEvent,
  PrintKot,
  PrintKotLine,
  PrintLine,
  PrintOrder,
  PrintOrderStatus,
  PrintOrderType,
  PrintPayment,
  PrintRider,
  PrintSettings,
  PrintShift,
  PrintTable,
  PrintUser,
  PrintVoid,
  ShiftSummary,
} from './types'
