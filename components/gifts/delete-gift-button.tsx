'use client'

import { useState, useTransition } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { deleteGift } from '@/lib/gifts/actions'

export function DeleteGiftButton({ giftId }: { giftId: string }) {
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setConfirming(true)}
        className="w-full rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        Eliminar rascunho
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-3">
      <p className="flex-1 text-xs font-medium text-destructive">Tens a certeza? Esta ação não pode ser desfeita.</p>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => setConfirming(false)}
      >
        Cancelar
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={pending}
        onClick={() => startTransition(() => deleteGift(giftId))}
      >
        {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
        Eliminar
      </Button>
    </div>
  )
}
