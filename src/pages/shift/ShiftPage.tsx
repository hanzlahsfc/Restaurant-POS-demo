import { motion } from 'framer-motion'
import { Clock } from 'lucide-react'

export default function ShiftPage() {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="p-6">
      <div className="rounded-2xl border border-line/80 bg-surface/70 p-6">
        <Clock className="mb-2 h-6 w-6 text-orange-400" />
        <h1 className="text-xl font-semibold text-fg">Shift</h1>
        <p className="text-sm text-muted">Cash drawer &amp; shift handover</p>
      </div>
    </motion.div>
  )
}
