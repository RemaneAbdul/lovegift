'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Printer,
  QrCode,
  Share2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedbackPopup, type FeedbackPopupData } from '@/components/ui/feedback-popup'
import { formatPrice, paymentAccounts, siteConfig } from '@/config/site'
import { startCheckout, type ActionState } from '@/lib/gifts/actions'
import { paymentStatusLabels, providerLabels } from '@/lib/gifts/schema'
import type { GiftStatus, PaymentRecord } from '@/types/gift'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

export function CheckoutPanel({
  giftId,
  giftSlug,
  giftStatus,
  giftTitle,
  isPaid = false,
  packageName,
  priceMzn,
  hasQrCode,
  latestPayment,
  onPaymentSubmitted,
  onBackToEdit,
}: {
  giftId: string
  giftSlug: string
  giftStatus: GiftStatus
  giftTitle?: string
  isPaid?: boolean
  packageName: string
  priceMzn: number
  hasQrCode: boolean
  latestPayment: PaymentRecord | null
  onPaymentSubmitted?: (message: string) => void
  onBackToEdit?: () => void
}) {
  const boundAction = startCheckout.bind(null, giftId)
  const [state, action, pending] = useActionState<ActionState, FormData>(boundAction, undefined)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedAccount, setCopiedAccount] = useState(false)
  const [musicRequest, setMusicRequest] = useState('')
  const [provider, setProvider] = useState<'emola' | 'bim'>(
    latestPayment?.provider === 'bim' ? 'bim' : 'emola',
  )
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null)
  const previewHref = `/conta/presentes/${giftId}/preview`
  const onSubmittedRef = useRef(onPaymentSubmitted)
  onSubmittedRef.current = onPaymentSubmitted
  const lastHandledRef = useRef<ActionState>(undefined)

  const account = paymentAccounts[provider]
  const alreadyPaid = isPaid || giftStatus === 'published' || latestPayment?.status === 'paid'

  useEffect(() => {
    if (!state || state === lastHandledRef.current) return
    lastHandledRef.current = state
    if (state.ok) {
      if (onSubmittedRef.current) {
        onSubmittedRef.current(state.ok)
        return
      }
      setPopup({
        id: Date.now(),
        type: 'success',
        title: 'Aguarda pela Actualização',
        message: state.ok,
        previewHref,
        previewLabel: 'Pré-visualizar',
      })
    } else if (state.error) {
      setPopup({
        id: Date.now(),
        type: 'error',
        title: 'Verifica os dados',
        message: state.error,
      })
    }
  }, [state, previewHref])

  const baseUrl = siteConfig.url.replace(/\/$/, '')
  const publicUrl = `${baseUrl}/p/${giftSlug}`
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(`Preparei um presente digital especial para ti: ${publicUrl}`)}`
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=360x360&color=741f3d&bgcolor=ffffff&data=${encodeURIComponent(publicUrl)}`

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopiedLink(true)
      setPopup({
        id: Date.now(),
        type: 'success',
        title: 'Link copiado!',
        message: 'O link exclusivo do presente foi copiado para a área de transferência.',
        previewHref: `/p/${giftSlug}`,
        previewLabel: 'Abrir presente',
      })
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // Ignore clipboard failures
    }
  }

  function handlePrintQr() {
    const win = window.open('', '_blank', 'width=520,height=640')
    if (!win) return
    const safeTitle = (giftTitle || 'Presente LOVEGIFT').replace(/[<>&"]/g, '')
    win.document.write(`<!doctype html><html lang="pt-MZ"><head><meta charset="utf-8"><title>QR Code — ${safeTitle}</title>
      <style>
        body { font-family: Georgia, serif; text-align: center; padding: 48px 24px; color: #741f3d; background: #fff9f4; }
        .card { max-width: 360px; margin: 0 auto; border: 2px solid #ecdbe1; border-radius: 24px; padding: 32px; background: #fff; }
        img { width: 240px; height: 240px; margin: 20px auto; display: block; border-radius: 12px; }
        p { font-family: system-ui, sans-serif; font-size: 13px; color: #666; word-break: break-all; }
        @media print { body { background: #fff; } .no-print { display: none; } }
      </style></head><body>
      <div class="card">
        <div style="font-size:11px;letter-spacing:0.25em;text-transform:uppercase;color:#c45a78;font-family:system-ui,sans-serif;font-weight:700;">LOVEGIFT</div>
        <h1 style="margin:10px 0 6px;font-size:26px;">${safeTitle}</h1>
        <p>Aponta a câmara do telemóvel para abrir</p>
        <img src="${qrUrl}" alt="QR Code" onload="window.print()" />
        <p>${publicUrl}</p>
      </div></body></html>`)
    win.document.close()
  }

  async function handleCopyAccount() {
    try {
      await navigator.clipboard.writeText(account.number)
      setCopiedAccount(true)
      setPopup({
        id: Date.now(),
        type: 'success',
        title: `${account.name} copiado!`,
        message: `Número ${account.number} copiado. Transfere ${formatPrice(priceMzn)} e depois envia a referência abaixo.`,
        previewHref,
        previewLabel: 'Pré-visualizar',
      })
      setTimeout(() => setCopiedAccount(false), 2000)
    } catch {
      // Ignore clipboard failures
    }
  }

  // Already paid: NEVER show e-Mola / BIM payment methods again
  if (alreadyPaid) {
    return (
      <div className="flex flex-col gap-5 rounded-3xl border border-primary/20 bg-card p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
            <CheckCircle2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-serif text-2xl font-semibold text-primary">Presente pago e publicado!</h2>
            <p className="text-sm text-muted-foreground">
              Podes continuar a editar o conteúdo sempre que quiseres — o link abaixo mantém-se atualizado.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2">
          <input
            type="text"
            readOnly
            value={publicUrl}
            aria-label="Link exclusivo do presente"
            className="min-w-0 flex-1 bg-transparent text-xs font-medium text-foreground outline-none"
          />
          <Button type="button" variant="ghost" size="sm" onClick={handleCopyLink} className="shrink-0 rounded-lg">
            {copiedLink ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
            {copiedLink ? 'Copiado' : 'Copiar'}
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
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={handlePrintQr} className="h-9 rounded-full px-4">
                <Printer className="size-4" aria-hidden="true" />
                Imprimir QR
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-9 rounded-full px-4"
                render={<a href={qrUrl} target="_blank" rel="noopener noreferrer" />}
                nativeButton={false}
              >
                Abrir imagem
              </Button>
            </div>
          </div>
        )}

        <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6">
      {onBackToEdit && (
        <button
          type="button"
          onClick={onBackToEdit}
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar a editar o presente
        </button>
      )}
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
            Transferência {providerLabels[latestPayment.provider]} registada ({paymentStatusLabels[latestPayment.status]})
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Origem: <strong className="text-foreground">{latestPayment.phone}</strong>
            {' · '}Valor: <strong className="text-foreground">{formatPrice(latestPayment.amount_mzn)}</strong>
            {latestPayment.provider_ref && (
              <>
                {' · '}Ref.: <strong className="text-foreground">{latestPayment.provider_ref}</strong>
              </>
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            Assim que confirmarmos a receção do valor na nossa conta, autorizamos e o teu presente fica publicado automaticamente.
          </p>
        </div>
      )}

      {latestPayment?.status === 'failed' && (
        <div className="flex items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <strong>Pagamento anterior recusado:</strong> {latestPayment.notes ?? 'Verifica os dados e envia novamente.'}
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
          <legend className="mb-1 text-sm font-medium text-foreground">1. Escolhe como transferir</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {(['emola', 'bim'] as const).map((item) => {
              const selected = provider === item
              const opt = paymentAccounts[item]
              return (
                <label
                  key={item}
                  className={`flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-center transition ${
                    selected
                      ? 'border-primary bg-secondary/80 text-primary shadow-sm ring-2 ring-primary/15'
                      : 'border-border bg-background text-foreground/80 hover:border-accent'
                  }`}
                >
                  <input
                    type="radio"
                    name="provider"
                    value={item}
                    checked={selected}
                    onChange={() => {
                      setProvider(item)
                      setCopiedAccount(false)
                    }}
                    className="sr-only"
                  />
                  <img
                    src={opt.logo}
                    alt={opt.name}
                    width={48}
                    height={48}
                    className="size-12 rounded-xl object-contain"
                  />
                  <span className="text-xs font-semibold">{opt.name}</span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2.5 rounded-2xl border border-primary/20 bg-secondary/40 p-4">
          <div className="flex items-center gap-3">
            <img
              src={account.logo}
              alt={account.name}
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-xl object-contain"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">{account.label}</p>
              <p className="font-mono text-xl font-bold tracking-wider text-primary">{account.number}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyAccount}
              className="shrink-0 rounded-full bg-background px-3"
            >
              {copiedAccount ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
              {copiedAccount ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {account.helper} Valor exato: <strong className="text-foreground">{formatPrice(priceMzn)}</strong>.
          </p>
        </div>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {provider === 'emola' ? '2. O teu número e-Mola (de onde transferiste)' : '2. Nome do titular ou conta/telefone BIM'}
          <input
            name="phone"
            type={provider === 'emola' ? 'tel' : 'text'}
            required
            maxLength={80}
            defaultValue={
              latestPayment?.provider === provider
                ? provider === 'emola'
                  ? latestPayment.phone.replace(/^258/, '')
                  : latestPayment.phone
                : ''
            }
            placeholder={provider === 'emola' ? '87 123 4567' : 'Ex.: João Silva / 400123456'}
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          3. Referência da transferência (opcional)
          <input
            name="providerRef"
            type="text"
            maxLength={80}
            defaultValue={latestPayment?.provider_ref ?? ''}
            placeholder={provider === 'emola' ? 'Ex.: EM261222.1234.A12345' : 'Ex.: ID da transferência BIM'}
            className={inputClass}
          />
          <span className="text-xs font-normal text-muted-foreground">
            Cola a referência do SMS/comprovativo para identificarmos e aprovarmos mais depressa no painel admin.
          </span>
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          4. Música pretendida (nota opcional para o admin)
          <textarea
            name="musicRequest"
            value={musicRequest}
            onChange={(event) => setMusicRequest(event.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Opcional: escreve o título ou link da música desejada."
            className="min-h-20 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25"
          />
        </label>

        <Button type="submit" disabled={pending} className="h-12 rounded-full text-sm font-semibold">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {latestPayment?.status === 'pending'
            ? 'Atualizar dados da transferência'
            : `Já transferi ${formatPrice(priceMzn)} (${account.name})`}
        </Button>
      </form>

      <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
    </div>
  )
}
