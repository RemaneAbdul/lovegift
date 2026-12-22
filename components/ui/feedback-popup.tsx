'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export type FeedbackPopupData = {
  id: number
  type: 'success' | 'error'
  title: string
  message: string
  previewHref?: string
  previewLabel?: string
}

const DURATION_SECONDS = 10

export function FeedbackPopup({
  data,
  onClose,
}: {
  data: FeedbackPopupData | null
  onClose: () => void
}) {
  const [remaining, setRemaining] = useState(DURATION_SECONDS)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const dataId = data?.id

  useEffect(() => {
    if (dataId == null) return
    setRemaining(DURATION_SECONDS)

    const interval = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    const timeout = window.setTimeout(() => {
      onCloseRef.current()
    }, DURATION_SECONDS * 1000)

    return () => {
      window.clearInterval(interval)
      window.clearTimeout(timeout)
    }
  }, [dataId])

  if (!data) return null

  const isError = data.type === 'error'
  const progressPct = Math.max(0, Math.min(100, (remaining / DURATION_SECONDS) * 100))

  return (
    <div
      role={isError ? 'alertdialog' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className="no-print fixed inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[80] mx-auto max-w-md sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full"
    >
      <div
        className={`overflow-hidden rounded-3xl border bg-card shadow-2xl shadow-primary/20 ${
          isError ? 'border-destructive/40' : 'border-primary/25'
        }`}
      >
        <div className="flex items-start gap-3 p-5">
          <span
            className={`mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-full ${
              isError ? 'bg-destructive/15 text-destructive' : 'bg-secondary text-primary'
            }`}
          >
            {isError ? (
              <AlertCircle className="size-5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-5" aria-hidden="true" />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className={`font-serif text-xl leading-tight font-semibold ${isError ? 'text-destructive' : 'text-primary'}`}>
                {data.title}
              </p>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground tabular-nums">
                  {remaining}s
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar notificação"
                  className="inline-flex size-7 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{data.message}</p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {data.previewHref && (
                <Button
                  size="sm"
                  className="h-9 rounded-full px-4"
                  onClick={onClose}
                  render={<Link href={data.previewHref} />}
                  nativeButton={false}
                >
                  <Eye className="size-4" aria-hidden="true" />
                  {data.previewLabel ?? 'Pré-visualizar presente'}
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" className="h-9 rounded-full px-4" onClick={onClose}>
                Fechar
              </Button>
            </div>
          </div>
        </div>

        <div className="h-1 w-full bg-muted">
          <div
            className={`h-full transition-all duration-1000 ease-linear ${isError ? 'bg-destructive' : 'bg-primary'}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  )
}
