'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  QrCode,
  Share2,
  Smartphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedbackPopup, type FeedbackPopupData } from '@/components/ui/feedback-popup'
import { formatPrice, siteConfig } from '@/config/site'
import { startCheckout, type ActionState } from '@/lib/gifts/actions'
import { paymentStatusLabels, providerLabels } from '@/lib/gifts/schema'
import type { GiftStatus, PaymentRecord } from '@/types/gift'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

export function CheckoutPanel({
  giftId,
  giftSlug,
  giftStatus,
  packageName,
  priceMzn,
  hasQrCode,
  latestPayment,
}: {
  giftId: string
  giftSlug: string
  giftStatus: GiftStatus
  packageName: string
  priceMzn: number
  hasQrCode: boolean
  latestPayment: PaymentRecord | null
}) {
  const boundAction = startCheckout.bind(null, giftId)
  const [state, action, pending] = useActionState<ActionState, FormData>(boundAction, undefined)
  const [copied, setCopied] = useState(false)
  const [provider, setProvider] = useState<'mpesa' | 'emola'>(latestPayment?.provider ?? 'mpesa')
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null)
  const previewHref = `/conta/presentes/${giftId}/preview`

  useEffect(() => {
    if (state?.ok) {
      setPopup({
        id: Date.now(),
        type: 'success',
        title: 'Pagamento registado!',
        message: state.ok,
        previewHref,
        previewLabel: 'Pré-visualizar',
      })
    } else if (state?.error) {
      setPopup({
        id: Date.now(),
        type: 'error',
        title: 'Erro no pagamento',
        message: state.error,
      })
    }
  }, [state, previewHref])

  const baseUrl = siteConfig.url.replace(/\/$/, '')
  const publicUrl = `${baseUrl}/p/${giftSlug}`
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`Preparei um presente digital especial para ti: ${publicUrl}`)}`
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&color=741f3d&bgcolor=ffffff&data=${encodeURIComponent(publicUrl)}`

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopied(true)
      setPopup({
        id: Date.now(),
        type: 'success',
        title: 'Link copiado!',
        message: 'O link exclusivo do presente foi copiado para a área de transferência.',
        previewHref: `/p/${giftSlug}`,
        previewLabel: 'Abrir presente',
      })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Ignore clipboard failures
    }
  }

  if (giftStatus === 'published') {
    return (
      <div className="flex flex-col gap-5 rounded-3xl border border-primary/20 bg-card p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
            <CheckCircle2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-primary">Presente publicado!</h2>
            <p className="text-sm text-muted-foreground">
              O link exclusivo já está ativo e pronto para surpreender.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
          <input
            type="text"
            readOnly
            value={publicUrl}
            aria-label="Link exclusivo do presente"
            className="w-full bg-transparent text-xs font-medium text-foreground outline-none"
          />
          <Button type="button" variant="ghost" size="sm" onClick={handleCopy} className="shrink-0 rounded-lg">
            {copied ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
            {copied ? 'Copiado' : 'Copiar'}
          </Button>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <Button className="h-11 rounded-full" render={<Link href={`/p/${giftSlug}`} target="_blank" />} nativeButton={false}>
            <ExternalLink className="size-4" aria-hidden="true" />
            Abrir presente
          </Button>
          <Button
            variant="outline"
            className="h-11 rounded-full"
            render={<a href={whatsappShareUrl} target="_blank" rel="noopener noreferrer" />}
            nativeButton={false}
          >
            <Share2 className="size-4" aria-hidden="true" />
            Partilhar no WhatsApp
          </Button>
        </div>

        {hasQrCode && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-background p-4 text-center">
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.15em] text-primary uppercase">
              <QrCode className="size-4" aria-hidden="true" />
              QR Code exclusivo
            </div>
            <img
              src={qrUrl}
              alt="QR Code para abrir o presente"
              width={200}
              height={200}
              className="rounded-xl border border-border bg-white p-2"
            />
            <a
              href={qrUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-primary underline underline-offset-4"
            >
              Abrir QR Code em tamanho grande
            </a>
          </div>
        )}

        <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">Publicar presente</p>
          <h2 className="font-serif text-2xl font-semibold text-primary">Pacote {packageName}</h2>
        </div>
        <p className="font-serif text-3xl font-semibold text-foreground">{formatPrice(priceMzn)}</p>
      </div>

      {latestPayment?.status === 'pending' && (
        <div className="flex flex-col gap-2 rounded-2xl border border-gold/50 bg-gold/10 p-4 text-sm">
          <div className="flex items-center gap-2 font-semibold text-foreground">
            <Clock className="size-4 text-primary" aria-hidden="true" />
            Pagamento {providerLabels[latestPayment.provider]} registado ({paymentStatusLabels[latestPayment.status]})
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Número: <strong className="text-foreground">{latestPayment.phone}</strong>
            {' · '}Valor: <strong className="text-foreground">{formatPrice(latestPayment.amount_mzn)}</strong>
            {latestPayment.provider_ref && (
              <>
                {' · '}Ref.: <strong className="text-foreground">{latestPayment.provider_ref}</strong>
              </>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            Assim que o pagamento for validado, o link exclusivo será ativado automaticamente aqui.
          </p>
        </div>
      )}

      {latestPayment?.status === 'failed' && (
        <div className="flex items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>Pagamento anterior recusado:</strong> {latestPayment.notes ?? 'Tenta enviar novamente.'}
          </div>
        </div>
      )}

      {state?.error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}
      {state?.ok && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-primary/20 bg-secondary/70 px-4 py-3 text-sm text-primary">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{state.ok}</span>
        </div>
      )}

      <form action={action} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-foreground">Método de pagamento</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {(['mpesa', 'emola'] as const).map((item) => {
              const selected = provider === item
              return (
                <label
                  key={item}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                    selected
                      ? 'border-primary bg-secondary text-primary shadow-sm'
                      : 'border-border bg-background text-foreground/80 hover:border-accent'
                  }`}
                >
                  <input
                    type="radio"
                    name="provider"
                    value={item}
                    checked={selected}
                    onChange={() => setProvider(item)}
                    className="sr-only"
                  />
                  <Smartphone className="size-4" aria-hidden="true" />
                  {providerLabels[item]}
                </label>
              )
            })}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Número {providerLabels[provider]}
          <input
            name="phone"
            type="tel"
            required
            defaultValue={latestPayment?.phone?.replace(/^258/, '') ?? ''}
            placeholder={provider === 'mpesa' ? '84 123 4567' : '86 123 4567'}
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Referência da transação (opcional)
          <input
            name="providerRef"
            type="text"
            maxLength={80}
            defaultValue={latestPayment?.provider_ref ?? ''}
            placeholder="Ex.: MP261222.1234.A12345"
            className={inputClass}
          />
          <span className="text-xs font-normal text-muted-foreground">
            Se já fizeste a transferência {providerLabels[provider]}, cola a referência SMS para confirmação mais rápida.
          </span>
        </label>

        <Button type="submit" disabled={pending} className="h-12 rounded-full text-sm font-semibold">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {latestPayment?.status === 'pending'
            ? 'Atualizar pedido de pagamento'
            : `Pagar ${formatPrice(priceMzn)} com ${providerLabels[provider]}`}
        </Button>
      </form>

      <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
    </div>
  )
}
