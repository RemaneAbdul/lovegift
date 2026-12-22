'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, CheckCircle2, Clock, Edit3, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedbackPopup, type FeedbackPopupData } from '@/components/ui/feedback-popup'
import { formatPrice } from '@/config/site'
import { providerLabels } from '@/lib/gifts/schema'
import { createClient } from '@/lib/supabase/client'
import type { GiftContent, GiftStatus, PaymentRecord, WeddingRsvpRecord } from '@/types/gift'
import { CheckoutPanel } from './checkout-panel'
import { DeleteGiftButton } from './delete-gift-button'
import { GiftEditor } from './gift-editor'
import { RsvpPanel } from './rsvp-panel'

type Step = 'edit' | 'payment' | 'waiting'

export function GiftEditorWorkspace({
  giftId,
  giftSlug,
  giftStatus,
  giftTitle,
  userId,
  initialTemplateSlug,
  initialContent,
  packageName,
  priceMzn,
  maxPhotos,
  maxVideos,
  hasMusic,
  hasCountdown,
  hasQrCode,
  isWedding,
  isPaid: initialIsPaid,
  latestPayment,
  rsvps,
  rsvpSetupPending,
}: {
  giftId: string
  giftSlug: string
  giftStatus: GiftStatus
  giftTitle: string
  userId: string
  initialTemplateSlug: string
  initialContent: GiftContent
  packageName: string
  priceMzn: number
  maxPhotos: number
  maxVideos: number
  hasMusic: boolean
  hasCountdown: boolean
  hasQrCode: boolean
  isWedding: boolean
  isPaid: boolean
  latestPayment: PaymentRecord | null
  rsvps: WeddingRsvpRecord[]
  rsvpSetupPending: boolean
}) {
  const router = useRouter()
  const [livePaid, setLivePaid] = useState(initialIsPaid)
  const [liveStatus, setLiveStatus] = useState<GiftStatus>(giftStatus)
  const [showPaidEditor, setShowPaidEditor] = useState(false)
  const [checking, setChecking] = useState(false)

  // Keep local state in sync when router.refresh() brings fresh server props
  useEffect(() => {
    setLivePaid(initialIsPaid)
    setLiveStatus(giftStatus)
  }, [initialIsPaid, giftStatus])

  // Unpaid gifts follow a strict sequential flow: 1. Edit -> 2. Payment -> 3. Aguarda pela Actualização
  const initialStep: Step =
    !initialIsPaid && latestPayment?.status === 'pending' ? 'waiting' : 'edit'

  const [step, setStep] = useState<Step>(initialStep)
  const [waitingMessage, setWaitingMessage] = useState<string>('')
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null)
  const previewHref = `/conta/presentes/${giftId}/preview`

  const checkPaymentStatus = useCallback(
    async (manual = false) => {
      if (manual) setChecking(true)
      try {
        const supabase = createClient()
        const { data: giftRow } = await supabase
          .from('gifts')
          .select('status')
          .eq('id', giftId)
          .maybeSingle()

        if (giftRow?.status === 'published') {
          setLiveStatus('published')
          setLivePaid(true)
          setShowPaidEditor(false)
          router.refresh()
          return
        }

        const { data: paymentRow } = await supabase
          .from('payments')
          .select('status')
          .eq('gift_id', giftId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (paymentRow?.status === 'paid') {
          setLiveStatus('published')
          setLivePaid(true)
          setShowPaidEditor(false)
          router.refresh()
          return
        }

        if (manual) {
          router.refresh()
        }
      } catch {
        if (manual) router.refresh()
      } finally {
        if (manual) {
          setTimeout(() => setChecking(false), 500)
        }
      }
    },
    [giftId, router],
  )

  // Auto-update as soon as admin confirms payment (polling every 5s + Realtime + tab focus)
  useEffect(() => {
    if (livePaid || step !== 'waiting') return

    const interval = window.setInterval(() => {
      checkPaymentStatus(false)
    }, 5000)

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkPaymentStatus(false)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onVisibility)

    let channel: ReturnType<ReturnType<typeof createClient>['channel']> | null = null
    try {
      const supabase = createClient()
      channel = supabase
        .channel(`gift-status-${giftId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'gifts',
            filter: `id=eq.${giftId}`,
          },
          (payload) => {
            const nextStatus = (payload.new as { status?: string } | null)?.status
            if (nextStatus === 'published') {
              setLiveStatus('published')
              setLivePaid(true)
              setShowPaidEditor(false)
              router.refresh()
            }
          },
        )
        .subscribe()
    } catch {
      // Polling fallback handles updates automatically
    }

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onVisibility)
      if (channel) {
        try {
          createClient().removeChannel(channel)
        } catch {
          // Ignore cleanup errors
        }
      }
    }
  }, [livePaid, step, giftId, checkPaymentStatus, router])

  function handleSavedUnpaid() {
    setStep('payment')
    setPopup({
      id: Date.now(),
      type: 'success',
      title: 'Alterações guardadas!',
      message: 'Segue agora para o pagamento para publicar o teu presente.',
      previewHref,
      previewLabel: 'Pré-visualizar',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handlePaymentSubmitted(message: string) {
    setWaitingMessage(message)
    setLiveStatus('pending_payment')
    setStep('waiting')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // After payment is confirmed: show ONLY the clean "Presente pago e publicado!" panel!
  if (livePaid) {
    if (showPaidEditor) {
      return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowPaidEditor(false)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar ao painel publicado
            </button>
          </div>

          <GiftEditor
            giftId={giftId}
            userId={userId}
            initialTemplateSlug={initialTemplateSlug}
            initialContent={initialContent}
            maxPhotos={maxPhotos}
            maxVideos={maxVideos}
            hasMusic={hasMusic}
            hasCountdown={hasCountdown}
            isWedding={isWedding}
          />

          {isWedding && <RsvpPanel giftId={giftId} initialRsvps={rsvps} setupPending={rsvpSetupPending} />}

          <DeleteGiftButton giftId={giftId} giftTitle={giftTitle} />
        </div>
      )
    }

    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-5 pt-2">
        <CheckoutPanel
          giftId={giftId}
          giftSlug={giftSlug}
          giftStatus={liveStatus}
          giftTitle={giftTitle}
          isPaid
          packageName={packageName}
          priceMzn={priceMzn}
          hasQrCode={hasQrCode}
          latestPayment={latestPayment}
        />

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
          <button
            type="button"
            onClick={() => setShowPaidEditor(true)}
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition hover:text-primary"
          >
            <Edit3 className="size-3.5" aria-hidden="true" />
            Editar conteúdo
          </button>
          <Link
            href="/conta"
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition hover:text-primary"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Os meus presentes
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Subtle 3-step indicator */}
      <nav
        aria-label="Etapas para publicar"
        className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 rounded-full border border-border bg-card p-1.5 shadow-sm"
      >
        {([
          { id: 'edit' as const, num: '1', label: 'Editar' },
          { id: 'payment' as const, num: '2', label: 'Pagamento' },
          { id: 'waiting' as const, num: '3', label: 'Actualização' },
        ]).map((item) => {
          const active = step === item.id
          const done =
            (item.id === 'edit' && (step === 'payment' || step === 'waiting')) ||
            (item.id === 'payment' && step === 'waiting')
          return (
            <div
              key={item.id}
              aria-current={active ? 'step' : undefined}
              className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold sm:text-sm ${
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : done
                    ? 'bg-secondary text-primary'
                    : 'text-muted-foreground'
              }`}
            >
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-current/15 text-[11px]">
                {done ? <CheckCircle2 className="size-3.5" /> : item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </div>
          )
        })}
      </nav>

      {/* Step 1: ONLY the editor */}
      {step === 'edit' && (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <GiftEditor
            giftId={giftId}
            userId={userId}
            initialTemplateSlug={initialTemplateSlug}
            initialContent={initialContent}
            maxPhotos={maxPhotos}
            maxVideos={maxVideos}
            hasMusic={hasMusic}
            hasCountdown={hasCountdown}
            isWedding={isWedding}
            onSaved={handleSavedUnpaid}
            saveButtonLabel="Guardar alterações e continuar para pagamento"
          />

          <DeleteGiftButton giftId={giftId} giftTitle={giftTitle} />
        </div>
      )}

      {/* Step 2: ONLY the payment panel */}
      {step === 'payment' && (
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
          <CheckoutPanel
            giftId={giftId}
            giftSlug={giftSlug}
            giftStatus={liveStatus}
            giftTitle={giftTitle}
            isPaid={false}
            packageName={packageName}
            priceMzn={priceMzn}
            hasQrCode={hasQrCode}
            latestPayment={latestPayment}
            onPaymentSubmitted={handlePaymentSubmitted}
            onBackToEdit={() => setStep('edit')}
          />
        </div>
      )}

      {/* Step 3: ONLY "Aguarda pela Actualização" + small "Actualizar a Página" button */}
      {step === 'waiting' && (
        <section className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 rounded-3xl border border-gold/50 bg-card p-8 text-center shadow-lg">
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-gold/20 text-primary">
            <Clock className="size-8" aria-hidden="true" />
          </span>

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold tracking-[0.22em] text-accent uppercase">Pedido enviado</p>
            <h2 className="font-serif text-3xl font-semibold text-primary sm:text-4xl">
              Aguarda pela Actualização
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {waitingMessage ||
                'Recebemos os dados da tua transferência. Assim que confirmarmos o valor na nossa conta, esta página será atualizada automaticamente.'}
            </p>
          </div>

          {latestPayment && (
            <div className="w-full rounded-2xl border border-border bg-background/70 p-4 text-left text-xs text-muted-foreground">
              <div className="flex justify-between gap-2 py-1">
                <span>Método</span>
                <strong className="text-foreground">{providerLabels[latestPayment.provider]}</strong>
              </div>
              <div className="flex justify-between gap-2 py-1">
                <span>Valor</span>
                <strong className="text-foreground">{formatPrice(latestPayment.amount_mzn)}</strong>
              </div>
              <div className="flex justify-between gap-2 py-1">
                <span>Origem</span>
                <strong className="text-foreground">{latestPayment.phone}</strong>
              </div>
              {latestPayment.provider_ref && (
                <div className="flex justify-between gap-2 py-1">
                  <span>Referência</span>
                  <strong className="break-all text-foreground">{latestPayment.provider_ref}</strong>
                </div>
              )}
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={checking}
            onClick={() => checkPaymentStatus(true)}
            className="h-10 rounded-full px-5"
          >
            <RefreshCw className={`size-3.5 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
            {checking ? 'A actualizar...' : 'Actualizar a Página'}
          </Button>
        </section>
      )}

      <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
    </div>
  )
}
