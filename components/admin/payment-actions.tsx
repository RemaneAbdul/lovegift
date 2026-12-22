'use client'

import { useActionState, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminConfirmPayment, adminRejectPayment, type ActionState } from '@/lib/gifts/actions'

export function AdminPaymentActions({
  paymentId,
  defaultRef,
}: {
  paymentId: string
  defaultRef?: string | null
}) {
  const [showReject, setShowReject] = useState(false)
  const [confirmState, confirmAction, confirmPending] = useActionState<ActionState, FormData>(
    adminConfirmPayment.bind(null, paymentId),
    undefined,
  )
  const [rejectState, rejectAction, rejectPending] = useActionState<ActionState, FormData>(
    adminRejectPayment.bind(null, paymentId),
    undefined,
  )

  const state = confirmState ?? rejectState

  return (
    <div className="flex flex-col gap-2">
      {state?.error && (
        <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-destructive">
          <AlertCircle className="size-3.5 shrink-0" />
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="flex items-center gap-1.5 text-xs font-medium text-primary">
          <CheckCircle2 className="size-3.5 shrink-0" />
          {state.ok}
        </p>
      )}

      {!showReject ? (
        <form action={confirmAction} className="flex flex-wrap items-center gap-2">
          <input
            name="providerRef"
            type="text"
            defaultValue={defaultRef ?? ''}
            placeholder="Ref. M-Pesa / e-Mola"
            maxLength={80}
            className="h-9 min-w-44 flex-1 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-accent"
          />
          <Button type="submit" size="sm" disabled={confirmPending} className="h-9 rounded-full px-4">
            {confirmPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="size-3.5" />
            )}
            Confirmar e publicar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-full px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setShowReject(true)}
          >
            <XCircle className="size-3.5" />
            Recusar
          </Button>
        </form>
      ) : (
        <form action={rejectAction} className="flex flex-wrap items-center gap-2">
          <input
            name="notes"
            type="text"
            placeholder="Motivo (ex.: referência não encontrada)"
            maxLength={200}
            className="h-9 min-w-44 flex-1 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-accent"
          />
          <Button type="submit" variant="destructive" size="sm" disabled={rejectPending} className="h-9 rounded-full px-4">
            {rejectPending && <Loader2 className="size-3.5 animate-spin" />}
            Confirmar recusa
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowReject(false)} className="h-9 rounded-full">
            Cancelar
          </Button>
        </form>
      )}
    </div>
  )
}
