'use client'

import { useActionState, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Music2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedbackPopup, type FeedbackPopupData } from '@/components/ui/feedback-popup'
import { loveGiftMusicLibrary } from '@/config/music-library'
import { templates } from '@/config/templates'
import { adminUpdateGift, type ActionState } from '@/lib/gifts/actions'
import type { GiftMusic, GiftMusicMode, GiftRecord } from '@/types/gift'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition focus:border-accent focus:ring-3 focus:ring-ring/25'

const textareaClass =
  'min-h-24 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm leading-relaxed text-foreground outline-none transition focus:border-accent focus:ring-3 focus:ring-ring/25'

export function AdminGiftEditor({ gift }: { gift: GiftRecord }) {
  const boundAction = adminUpdateGift.bind(null, gift.id)
  const [state, action, pending] = useActionState<ActionState, FormData>(boundAction, undefined)
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null)

  const initialMusic: GiftMusic = gift.content?.music ?? { mode: 'none' }
  const [musicMode, setMusicMode] = useState<GiftMusicMode>(initialMusic.mode)
  const [trackId, setTrackId] = useState(initialMusic.trackId ?? loveGiftMusicLibrary[0].id)
  const [musicLink, setMusicLink] = useState(
    initialMusic.mode === 'link' || initialMusic.mode === 'device'
      ? initialMusic.url ?? ''
      : gift.content?.musicUrl ?? '',
  )
  const [musicTitle, setMusicTitle] = useState(initialMusic.title ?? '')

  useEffect(() => {
    if (state?.ok) {
      setPopup({
        id: Date.now(),
        type: 'success',
        title: 'Presente atualizado!',
        message: state.ok,
        previewHref: gift.status === 'published' ? `/p/${gift.slug}` : undefined,
        previewLabel: 'Ver presente',
      })
    } else if (state?.error) {
      setPopup({
        id: Date.now(),
        type: 'error',
        title: 'Erro ao atualizar',
        message: state.error,
      })
    }
  }, [state, gift.slug, gift.status])

  const musicPayload: GiftMusic =
    musicMode === 'library'
      ? {
          mode: 'library',
          trackId,
          title: loveGiftMusicLibrary.find((t) => t.id === trackId)?.title || musicTitle || 'Música LOVEGIFT',
          artist: 'Biblioteca LOVEGIFT',
        }
      : musicMode === 'link'
        ? {
            mode: 'link',
            url: musicLink.trim(),
            title: musicTitle.trim() || 'Música especial',
          }
        : musicMode === 'device'
          ? {
              mode: 'device',
              url: musicLink.trim(),
              title: musicTitle.trim() || 'Música do dispositivo',
            }
          : { mode: 'none' }

  return (
    <form
      action={action}
      className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8"
    >
      <input type="hidden" name="musicJson" value={JSON.stringify(musicPayload)} />

      {state?.error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state?.ok && (
        <div role="status" className="flex items-start gap-2 rounded-xl border border-primary/20 bg-secondary/70 px-4 py-3 text-sm text-primary">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <span>{state.ok}</span>
        </div>
      )}

      {gift.content?.deletedByUser && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <span>
            <strong>Presente apagado pelo utilizador.</strong> Marca esta opção para restaurá-lo na conta do cliente.
          </span>
          <input type="checkbox" name="restoreForUser" className="size-5 shrink-0 accent-primary" />
        </label>
      )}

      {gift.content?.musicRequest && (
        <div className="rounded-2xl border border-gold/50 bg-gold/10 px-4 py-3 text-xs">
          <strong className="text-primary">Pedido de música do cliente:</strong>{' '}
          <span className="break-all text-foreground">{gift.content.musicRequest}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Modelo
          <select name="templateSlug" defaultValue={gift.template_slug} className={inputClass}>
            {templates.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Estado do presente
          <select name="status" defaultValue={gift.status} className={inputClass}>
            <option value="draft">Rascunho</option>
            <option value="pending_payment">A aguardar pagamento</option>
            <option value="published">Publicado</option>
          </select>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          De (remetente)
          <input name="senderName" defaultValue={gift.content?.senderName ?? ''} required maxLength={60} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Para (destinatário)
          <input name="recipientName" defaultValue={gift.content?.recipientName ?? ''} required maxLength={60} className={inputClass} />
        </label>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Título principal
        <input name="title" defaultValue={gift.content?.title ?? ''} required maxLength={100} className={inputClass} />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Mensagem do envelope
        <textarea name="openingMessage" defaultValue={gift.content?.openingMessage ?? ''} maxLength={300} rows={2} className="min-h-20 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent" />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Carta
        <textarea name="letter" defaultValue={gift.content?.letter ?? ''} maxLength={4000} rows={5} className={textareaClass} />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Assinatura
          <input name="signature" defaultValue={gift.content?.signature ?? ''} maxLength={80} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Mensagem final
          <input name="closingMessage" defaultValue={gift.content?.closingMessage ?? ''} maxLength={300} className={inputClass} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
          Data especial
          <input type="date" name="specialDate" defaultValue={gift.content?.specialDate ?? ''} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
          Modo contador
          <select name="counterMode" defaultValue={gift.content?.counterMode ?? 'since'} className={inputClass}>
            <option value="since">Desde</option>
            <option value="until">Até</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
          Etiqueta
          <input name="counterLabel" defaultValue={gift.content?.counterLabel ?? ''} maxLength={40} className={inputClass} />
        </label>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-primary">
          <Music2 className="size-4" />
          Música de fundo
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Fonte da música
            <select
              value={musicMode}
              onChange={(e) => setMusicMode(e.target.value as GiftMusicMode)}
              className={inputClass}
            >
              <option value="none">Sem música</option>
              <option value="library">Biblioteca LOVEGIFT</option>
              <option value="link">Link YouTube / Spotify</option>
              <option value="device">URL de áudio enviado</option>
            </select>
          </label>
          {musicMode === 'library' && (
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Faixa
              <select value={trackId} onChange={(e) => setTrackId(e.target.value)} className={inputClass}>
                {loveGiftMusicLibrary.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.moodLabel})
                  </option>
                ))}
              </select>
            </label>
          )}
          {(musicMode === 'link' || musicMode === 'device') && (
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Título curto exibido no leitor
              <input
                type="text"
                value={musicTitle}
                maxLength={80}
                onChange={(e) => setMusicTitle(e.target.value)}
                placeholder="Ex.: A nossa música"
                className={inputClass}
              />
            </label>
          )}
        </div>
        {(musicMode === 'link' || musicMode === 'device') && (
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            {musicMode === 'link' ? 'Link do YouTube ou Spotify' : 'URL HTTPS do ficheiro de áudio'}
            <input
              type="url"
              value={musicLink}
              onChange={(e) => setMusicLink(e.target.value)}
              placeholder={
                musicMode === 'link'
                  ? 'https://youtu.be/... ou https://open.spotify.com/track/...'
                  : 'https://...'
              }
              className={inputClass}
            />
          </label>
        )}
      </div>

      <Button type="submit" disabled={pending} className="h-12 rounded-full text-sm font-semibold">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
        Guardar alterações (Admin)
      </Button>

      <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
    </form>
  )
}
