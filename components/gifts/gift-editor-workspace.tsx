'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, CheckCircle2, Clock, Edit3, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedbackPopup, type FeedbackPopupData } from '@/components/ui/feedback-popup'
import { formatPrice } from '@/config/site'
import { providerLabels } from '@/lib/gifts/schema'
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
  isPaid,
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
  // Unpaid gifts follow a clean sequential flow: 1. Edit -> 2. Payment -> 3. Aguarda pela Actualização
  // Paid gifts NEVER display payment methods — only editor + published link/QR (+ RSVP if Wedding).
  const initialStep: Step =
    !isPaid && latestPayment?.status === 'pending' ? 'waiting' : 'edit'

  const [step, setStep] = useState<Step>(initialStep)
  const [waitingMessage, setWaitingMessage] = useState<string>('')
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null)
  const previewHref = `/conta/presentes/${giftId}/preview`

  function handleSavedUnpaid() {
    setStep('payment')
    setPopup({
      id: Date.now(),
      type: 'success',
      title: 'Alterações guardadas!',
      message: 'Segue agora para o pagamento abaixo para publicar o teu presente.',
      previewHref,
      previewLabel: 'Pré-visualizar',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handlePaymentSubmitted(message: string) {
    setWaitingMessage(message)
    setStep('waiting')
    setPopup({
      id: Date.now(),
      type: 'success',
      title: 'Aguarda pela Actualização',
      message,
      previewHref,
      previewLabel: 'Pré-visualizar',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (isPaid) {
    return (
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7">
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
        </div>

        <div className="flex flex-col gap-4 lg:sticky lg:top-24 lg:col-span-5">
          <CheckoutPanel
            giftId={giftId}
            giftSlug={giftSlug}
            giftStatus={giftStatus}
            giftTitle={giftTitle}
            isPaid
            packageName={packageName}
            priceMzn={priceMzn}
            hasQrCode={hasQrCode}
            latestPayment={latestPayment}
          />

          {isWedding && <RsvpPanel giftId={giftId} initialRsvps={rsvps} setupPending={rsvpSetupPending} />}

          <DeleteGiftButton giftId={giftId} giftTitle={giftTitle} />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Subtle 3-step indicator */}
      <nav aria-label="Etapas para publicar" className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 rounded-full border border-border bg-card p-1.5 shadow-sm">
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
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'edit' || done || (item.id === 'payment' && step === 'waiting')) {
                  setStep(item.id)
                }
              }}
              className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition sm:text-sm ${
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : done
                    ? 'bg-secondary text-primary hover:bg-secondary/80'
                    : 'text-muted-foreground'
              }`}
            >
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-current/15 text-[11px]">
                {done ? <CheckCircle2 className="size-3.5" /> : item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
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
            giftStatus={giftStatus}
            giftTitle={giftTitle}
            isPaid={false}
            packageName={packageName}
            priceMzn={priceMzn}
            hasQrCode={hasQrCode}
            latestPayment={latestPayment}
            onPaymentSubmitted={handlePaymentSubmitted}
            onBackToEdit={() => setStep('edit')}
          />

          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-10 rounded-full px-5"
              render={<Link href={previewHref} />}
              nativeButton={false}
            >
              <Eye className="size-4" aria-hidden="true" />
              Pré-visualizar antes de pagar
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: ONLY the waiting message */}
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
                'Recebemos os dados da tua transferência. Assim que confirmarmos o valor na nossa conta, o teu presente será publicado automaticamente.'}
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

          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button className="h-11 rounded-full px-5" render={<Link href={previewHref} />} nativeButton={false}>
              <Eye className="size-4" aria-hidden="true" />
              Pré-visualizar
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full px-5"
              onClick={() => setStep('edit')}
            >
              <Edit3 className="size-4" aria-hidden="true" />
              Voltar a editar
            </Button>
          </div>

          <Link
            href="/conta"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Voltar aos meus presentes
          </Link>
        </section>
      )}

      <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
    </div>
  )
}
