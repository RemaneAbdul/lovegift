'use client'

import Link from 'next/link'
import { useActionState, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  ImagePlus,
  Loader2,
  Save,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { updateGiftContent, type ActionState } from '@/lib/gifts/actions'
import { createClient } from '@/lib/supabase/client'
import type { GiftContent, GiftPhoto } from '@/types/gift'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

const textareaClass =
  'min-h-28 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-3 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

export function GiftEditor({
  giftId,
  userId,
  initialContent,
  maxPhotos,
  hasCountdown,
}: {
  giftId: string
  userId: string
  initialContent: GiftContent
  maxPhotos: number
  hasCountdown: boolean
}) {
  const boundAction = updateGiftContent.bind(null, giftId)
  const [state, action, pending] = useActionState<ActionState, FormData>(boundAction, undefined)
  const [photos, setPhotos] = useState<GiftPhoto[]>(initialContent.photos ?? [])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (!files.length) return

    setUploadError(null)
    const remaining = maxPhotos - photos.length
    if (remaining <= 0) {
      setUploadError(`Já atingiste o limite de ${maxPhotos} fotografias deste pacote.`)
      return
    }

    const toUpload = files.slice(0, remaining)
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

    setUploading(true)
    const supabase = createClient()
    const uploaded: GiftPhoto[] = []

    try {
      for (const file of toUpload) {
        if (!allowed.includes(file.type)) {
          setUploadError('Formato inválido. Usa JPG, PNG, WebP ou GIF.')
          continue
        }
        if (file.size > 5 * 1024 * 1024) {
          setUploadError('Cada fotografia deve ter no máximo 5 MB.')
          continue
        }

        const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
        const path = `${userId}/${giftId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

        const { error } = await supabase.storage.from('gift-photos').upload(path, file, {
          cacheControl: '3600',
          upsert: false,
        })

        if (error) {
          setUploadError('Não foi possível enviar uma das fotografias. Tenta novamente.')
          continue
        }

        const { data } = supabase.storage.from('gift-photos').getPublicUrl(path)
        if (data?.publicUrl) {
          uploaded.push({ src: data.publicUrl, caption: '' })
        }
      }

      if (uploaded.length > 0) {
        setPhotos((prev) => [...prev, ...uploaded])
      }
    } finally {
      setUploading(false)
    }
  }

  function updateCaption(index: number, caption: string) {
    setPhotos((prev) => prev.map((p, i) => (i === index ? { ...p, caption } : p)))
  }

  function movePhoto(index: number, delta: -1 | 1) {
    setPhotos((prev) => {
      const target = index + delta
      if (target < 0 || target >= prev.length) return prev
      const copy = [...prev]
      const [item] = copy.splice(index, 1)
      copy.splice(target, 0, item)
      return copy
    })
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  return (
    <form action={action} className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-sm md:p-8">
      <input type="hidden" name="photosJson" value={JSON.stringify(photos)} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-primary">Conteúdo do presente</h2>
          <p className="text-sm text-muted-foreground">Edita textos, datas e fotografias — guarda antes de pré-visualizar.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-9 rounded-full px-4"
          render={<Link href={`/conta/presentes/${giftId}/preview`} />}
          nativeButton={false}
        >
          <Eye className="size-4" aria-hidden="true" />
          Pré-visualizar
        </Button>
      </div>

      {state?.error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      )}
      {state?.ok && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-secondary/70 px-4 py-3 text-sm text-primary">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{state.ok}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          De (o teu nome)
          <input
            name="senderName"
            defaultValue={initialContent.senderName}
            required
            maxLength={60}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Para (quem recebe)
          <input
            name="recipientName"
            defaultValue={initialContent.recipientName}
            required
            maxLength={60}
            className={inputClass}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Título principal
        <input
          name="title"
          defaultValue={initialContent.title}
          required
          maxLength={100}
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Mensagem do envelope (antes de abrir)
        <textarea
          name="openingMessage"
          defaultValue={initialContent.openingMessage}
          maxLength={300}
          rows={2}
          className="min-h-20 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-3 focus:ring-ring/25"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        A tua carta
        <textarea
          name="letter"
          defaultValue={initialContent.letter}
          maxLength={4000}
          rows={6}
          className={textareaClass}
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Assinatura
          <input
            name="signature"
            defaultValue={initialContent.signature}
            maxLength={80}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Mensagem final
          <input
            name="closingMessage"
            defaultValue={initialContent.closingMessage}
            maxLength={300}
            className={inputClass}
          />
        </label>
      </div>

      <div className="rounded-2xl border border-border bg-background/60 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-primary">Contador de data especial</h3>
          {!hasCountdown && (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">Opcional</span>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Data
            <input
              type="date"
              name="specialDate"
              defaultValue={initialContent.specialDate ?? ''}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Modo
            <select
              name="counterMode"
              defaultValue={initialContent.counterMode ?? 'since'}
              className={inputClass}
            >
              <option value="since">Desde a data (juntos há)</option>
              <option value="until">Até à data (faltam)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Etiqueta
            <input
              name="counterLabel"
              defaultValue={initialContent.counterLabel ?? ''}
              maxLength={40}
              placeholder="Ex.: Juntos há"
              className={inputClass}
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-primary">
              Fotografias ({photos.length}/{maxPhotos})
            </h3>
            <p className="text-xs text-muted-foreground">JPG, PNG, WebP ou GIF até 5 MB cada. Clica em guardar após alterações.</p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading || photos.length >= maxPhotos}
            onClick={() => fileRef.current?.click()}
            className="h-9 rounded-full px-4"
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-4" aria-hidden="true" />
            )}
            Adicionar fotos
          </Button>
        </div>

        {uploadError && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {uploadError}
          </p>
        )}

        {photos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
            Ainda não adicionaste fotografias. A primeira fotografia aparece na capa do presente.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {photos.map((photo, index) => (
              <li
                key={photo.src + index}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center"
              >
                <img
                  src={photo.src}
                  alt={photo.caption || `Foto ${index + 1}`}
                  className="size-20 shrink-0 rounded-lg object-cover"
                />
                <div className="flex flex-1 flex-col gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    {index === 0 ? 'Foto de capa' : `Foto ${index + 1}`}
                  </span>
                  <input
                    type="text"
                    value={photo.caption ?? ''}
                    maxLength={140}
                    onChange={(e) => updateCaption(index, e.target.value)}
                    placeholder="Escreve uma legenda carinhosa (opcional)"
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-accent"
                  />
                </div>
                <div className="flex items-center gap-1 self-end sm:self-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={index === 0}
                    onClick={() => movePhoto(index, -1)}
                    aria-label="Mover para cima"
                  >
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    disabled={index === photos.length - 1}
                    onClick={() => movePhoto(index, 1)}
                    aria-label="Mover para baixo"
                  >
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removePhoto(index)}
                    aria-label="Remover fotografia"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button type="submit" disabled={pending || uploading} className="h-12 rounded-full text-sm font-semibold">
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <Save className="size-4" aria-hidden="true" />
        )}
        Guardar alterações
      </Button>
    </form>
  )
}
