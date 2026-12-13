import { useEffect, useState } from 'react'

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function parts(date: Date) {
  const hours24 = date.getHours()
  const hours12 = hours24 % 12 || 12
  const suffix = hours24 >= 12 ? 'PM' : 'AM'
  return {
    time: `${pad(hours12)}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
    suffix,
    date: date.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }),
  }
}

export default function LiveClock({ compact = false }: { compact?: boolean }) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const { time, suffix, date } = parts(now)

  if (compact) {
    return (
      <div className="flex flex-col items-end leading-none">
        <span className="tabular text-[13px] font-semibold tracking-tight text-fg">
          {time}
          <span className="ml-1 text-[10px] font-medium text-muted">{suffix}</span>
        </span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">{date}</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-line/70 bg-surface/60 px-3 py-1.5">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-orange-400" />
      </span>
      <div className="flex flex-col leading-none">
        <span className="tabular text-[13px] font-semibold tracking-tight text-fg">
          {time}
          <span className="ml-1 text-[10px] font-medium text-muted">{suffix}</span>
        </span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted">{date}</span>
      </div>
    </div>
  )
}
