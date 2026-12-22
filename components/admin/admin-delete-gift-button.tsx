'use client'

import { useState, useTransition } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminDeleteGift } from '@/lib/gifts/actions'

export function AdminDeleteGiftButton({
  giftId,
  giftTitle,
  compact = true,
}: {
  giftId: string
  giftTitle?: string
  compact?: boolean
}) {
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setConfirming(true)}
        className={`rounded-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive ${
          compact ? 'h-9 px-3' : 'h-10 px-4'
        }`}
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        Apagar
      </Button>
    )
  }

  return (
    <div
      role="dialog"
      aria-label="Confirmar eliminação de presente"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-xs"
    >
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <Trash2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-serif text-2xl font-semibold text-primary">Apagar presente?</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {giftTitle ? (
                <>
                  O presente <strong className="text-foreground">{giftTitle}</strong> e os pagamentos associados serão removidos permanentemente.
                </>
              ) : (
                'Este presente e os pagamentos associados serão removidos permanentemente.'
              )}
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="rounded-full px-4"
            disabled={pending}
            onClick={() => setConfirming(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="rounded-full px-5"
            disabled={pending}
            onClick={() => startTransition(() => adminDeleteGift(giftId))}
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Sim, apagar
          </Button>
        </div>
      </div>
    </div>
  )
}
