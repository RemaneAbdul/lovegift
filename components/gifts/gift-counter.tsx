'use client'

import { useEffect, useState } from 'react'

function parseSafeDate(raw: string): Date {
  // iPhone Safari handles full ISO or YYYY-MM-DDT12:00:00 cleanly
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00` : raw.replace(' ', 'T')
  const d = new Date(normalized)
  return Number.isNaN(d.getTime()) ? new Date() : d
}

function diffParts(target: Date, mode: 'since' | 'until') {
  const now = new Date()
  const ms = Math.max(0, mode === 'since' ? now.getTime() - target.getTime() : target.getTime() - now.getTime())
  const totalSeconds = Math.floor(ms / 1000)
  return {
    dias: Math.floor(totalSeconds / 86400),
    horas: Math.floor((totalSeconds % 86400) / 3600),
    minutos: Math.floor((totalSeconds % 3600) / 60),
    segundos: totalSeconds % 60,
  }
}

export function GiftCounter({
  date,
  mode,
  label,
  primary,
  surface,
}: {
  date: string
  mode: 'since' | 'until'
  label: string
  primary: string
  surface: string
}) {
  const [parts, setParts] = useState<ReturnType<typeof diffParts> | null>(null)

  useEffect(() => {
    const target = parseSafeDate(date)
    setParts(diffParts(target, mode))
    const id = setInterval(() => setParts(diffParts(target, mode)), 1000)
    return () => clearInterval(id)
  }, [date, mode])

  const formatted = new Intl.DateTimeFormat('pt-MZ', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseSafeDate(date))

  return (
    <div className="flex flex-col items-center gap-5 text-center sm:gap-6">
      <p className="text-xs font-semibold tracking-[0.25em] uppercase opacity-70">{label}</p>
      <div className="grid w-full max-w-md grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-2" role="timer" aria-live="off">
        {(['dias', 'horas', 'minutos', 'segundos'] as const).map((k) => (
          <div key={k} className="flex flex-col items-center gap-1 rounded-2xl px-2 py-4 shadow-sm" style={{ backgroundColor: surface }}>
            <span className="font-serif text-3xl font-semibold tabular-nums md:text-4xl" style={{ color: primary }}>
              {parts ? parts[k].toLocaleString('pt-MZ') : '—'}
            </span>
            <span className="text-[11px] tracking-wide uppercase opacity-70">{k}</span>
          </div>
        ))}
      </div>
      <p className="text-sm opacity-70">
        {mode === 'since' ? 'Desde' : 'Até'} {formatted}
      </p>
    </div>
  )
}
