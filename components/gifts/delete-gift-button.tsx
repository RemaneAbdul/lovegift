'use client'

import { useState, useTransition } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { deleteGift } from '@/lib/gifts/actions'

export function DeleteGiftButton({
  giftId,
  giftTitle,
  compact = false,
}: {
  giftId: string
  giftTitle?: string
  compact?: boolean
}) {
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()

  if (!confirming) {
    if (compact) {
      return (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setConfirming(true)}
          aria-label={giftTitle ? `Eliminar ${giftTitle}` : 'Eliminar presente'}
          className="rounded-full border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          Eliminar
        </Button>
      )
    }

    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(true)}
        className="w-full rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        Eliminar presente
      </Button>
    )
  }

  return (
    <div
      role="dialog"
      aria-label="Confirmar eliminação"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-xs"
    >
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-2xl">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <Trash2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-serif text-2xl font-semibold text-primary">Eliminar presente?</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {giftTitle ? (
                <>
                  O presente <strong className="text-foreground">{giftTitle}</strong> será apagado permanentemente.
                </>
              ) : (
                'Este presente guardado será apagado permanentemente.'
              )}{' '}
              Esta ação não pode ser desfeita.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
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
            onClick={() => startTransition(() => deleteGift(giftId))}
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Sim, eliminar
          </Button>
        </div>
      </div>
    </div>
  )
}
