'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Eye,
  Heart,
  ImagePlus,
  Loader2,
  Palette,
  Plus,
  Save,
  Trash2,
  Video,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedbackPopup, type FeedbackPopupData } from '@/components/ui/feedback-popup'
import { templates } from '@/config/templates'
import {
  changeGiftTemplate,
  saveGiftMusic,
  saveGiftPhotos,
  saveGiftVideos,
  updateGiftContent,
  type ActionState,
} from '@/lib/gifts/actions'
import { createClient } from '@/lib/supabase/client'
import type {
  GiftAnimationStyle,
  GiftContent,
  GiftCoupleStory,
  GiftCustomization,
  GiftEventInfo,
  GiftFontStyle,
  GiftGalleryLayout,
  GiftMusic,
  GiftPhoto,
  GiftTimelineItem,
  GiftVideo,
} from '@/types/gift'
import { MusicPicker } from './music-picker'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

const textareaClass =
  'min-h-24 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

export function GiftEditor({
  giftId,
  userId,
  initialTemplateSlug,
  initialContent,
  maxPhotos,
  maxVideos = 0,
  hasMusic = false,
  hasCountdown,
  isWedding = false,
  onSaved,
  saveButtonLabel,
}: {
  giftId: string
  userId: string
  initialTemplateSlug: string
  initialContent: GiftContent
  maxPhotos: number
  maxVideos?: number
  hasMusic?: boolean
  hasCountdown: boolean
  isWedding?: boolean
  onSaved?: () => void
  saveButtonLabel?: string
}) {
  const boundAction = updateGiftContent.bind(null, giftId)
  const [state, action, pending] = useActionState<ActionState, FormData>(boundAction, undefined)

  const [templateSlug, setTemplateSlug] = useState(initialTemplateSlug)
  const [photos, setPhotos] = useState<GiftPhoto[]>(Array.isArray(initialContent?.photos) ? initialContent.photos : [])
  const [videos, setVideos] = useState<GiftVideo[]>(Array.isArray(initialContent?.videos) ? initialContent.videos : [])
  const [music, setMusic] = useState<GiftMusic>(initialContent?.music ?? { mode: 'none' })
  const [customization, setCustomization] = useState<GiftCustomization>(initialContent?.customization ?? {})
  const [coupleStory, setCoupleStory] = useState<GiftCoupleStory>(initialContent?.coupleStory ?? {})
  const [eventInfo, setEventInfo] = useState<GiftEventInfo>(initialContent?.eventInfo ?? {})
  const [program, setProgram] = useState<GiftTimelineItem[]>(
    Array.isArray(initialContent?.eventInfo?.program) ? initialContent.eventInfo.program : [],
  )
  const [rsvpEnabled, setRsvpEnabled] = useState<boolean>(initialContent?.rsvpEnabled ?? isWedding)

  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [changingTemplate, setChangingTemplate] = useState(false)
  const [photoMessage, setPhotoMessage] = useState<{ type: 'error' | 'ok'; text: string } | null>(null)
  const [videoMessage, setVideoMessage] = useState<{ type: 'error' | 'ok'; text: string } | null>(null)
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null)
  const onSavedRef = useRef(onSaved)
  onSavedRef.current = onSaved
  const lastHandledStateRef = useRef<ActionState>(undefined)

  const previewHref = `/conta/presentes/${giftId}/preview`
  const availableTemplates = isWedding
    ? templates.filter((t) => t.categorySlug === 'wedding' || t.tier === 'wedding' || t.categorySlug === 'romantic')
    : templates

  useEffect(() => {
    if (!state || state === lastHandledStateRef.current) return
    lastHandledStateRef.current = state
    if (state.ok) {
      if (onSavedRef.current) {
        onSavedRef.current()
        return
      }
      setPopup({
        id: Date.now(),
        type: 'success',
        title: 'Alterações guardadas!',
        message: state.ok,
        previewHref,
        previewLabel: 'Pré-visualizar',
      })
    } else if (state.error) {
      setPopup({
        id: Date.now(),
        type: 'error',
        title: 'Erro ao guardar',
        message: state.error,
      })
    }
  }, [state, previewHref])

  async function handleTemplateChange(nextSlug: string) {
    setTemplateSlug(nextSlug)
    setChangingTemplate(true)
    try {
      const res = await changeGiftTemplate(giftId, nextSlug)
      if (!res.ok) {
        setPopup({ id: Date.now(), type: 'error', title: 'Erro no modelo', message: res.error })
      } else {
        setPopup({
          id: Date.now(),
          type: 'success',
          title: 'Modelo atualizado!',
          message: 'O novo tema já está aplicado ao teu presente.',
          previewHref,
          previewLabel: 'Pré-visualizar',
        })
      }
    } finally {
      setChangingTemplate(false)
    }
  }

  async function persistPhotos(nextPhotos: GiftPhoto[], okText: string) {
    try {
      const res = await saveGiftPhotos(giftId, nextPhotos)
      if (!res.ok) {
        setPhotoMessage({ type: 'error', text: res.error })
        setPopup({ id: Date.now(), type: 'error', title: 'Erro nas fotografias', message: res.error })
      } else {
        setPhotoMessage({ type: 'ok', text: okText })
        setPopup({
          id: Date.now(),
          type: 'success',
          title: 'Fotografias atualizadas!',
          message: okText,
          previewHref,
          previewLabel: 'Pré-visualizar',
        })
      }
    } catch {
      const fallback = 'As fotos estão prontas. Clica em "Guardar alterações" para confirmar.'
      setPhotoMessage({ type: 'error', text: fallback })
      setPopup({ id: Date.now(), type: 'error', title: 'Aviso', message: fallback })
    }
  }

  async function persistVideos(nextVideos: GiftVideo[], okText: string) {
    try {
      const res = await saveGiftVideos(giftId, nextVideos)
      if (!res.ok) {
        setVideoMessage({ type: 'error', text: res.error })
        setPopup({ id: Date.now(), type: 'error', title: 'Erro nos vídeos', message: res.error })
      } else {
        setVideoMessage({ type: 'ok', text: okText })
        setPopup({
          id: Date.now(),
          type: 'success',
          title: 'Vídeos atualizados!',
          message: okText,
          previewHref,
          previewLabel: 'Pré-visualizar',
        })
      }
    } catch {
      const fallback = 'Os vídeos estão prontos. Clica em "Guardar alterações" para confirmar.'
      setVideoMessage({ type: 'error', text: fallback })
      setPopup({ id: Date.now(), type: 'error', title: 'Aviso', message: fallback })
    }
  }

  async function handleMusicChange(next: GiftMusic, autoSave = false) {
    setMusic(next)
    if (!autoSave) return
    const res = await saveGiftMusic(giftId, next)
    if (!res.ok) {
      setPopup({ id: Date.now(), type: 'error', title: 'Erro na música', message: res.error })
    } else {
      setPopup({
        id: Date.now(),
        type: 'success',
        title: next.mode === 'none' ? 'Música removida' : 'Música guardada!',
        message:
          next.mode === 'none'
            ? 'A música de fundo foi removida do presente.'
            : `Música "${next.title || 'selecionada'}" pronta para tocar ao abrir o presente.`,
        previewHref,
        previewLabel: 'Pré-visualizar',
      })
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (!files.length) return

    setPhotoMessage(null)
    const remaining = maxPhotos - photos.length
    if (remaining <= 0) {
      setPhotoMessage({ type: 'error', text: `Já atingiste o limite de ${maxPhotos} fotografias deste pacote.` })
      return
    }

    const toUpload = files.slice(0, remaining)
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

    setUploadingPhoto(true)
    const uploaded: GiftPhoto[] = []

    try {
      const supabase = createClient()
      for (const file of toUpload) {
        if (!allowed.includes(file.type)) {
          setPhotoMessage({ type: 'error', text: 'Formato inválido. Usa JPG, PNG, WebP ou GIF.' })
          continue
        }
        if (file.size > 5 * 1024 * 1024) {
          setPhotoMessage({ type: 'error', text: 'Cada fotografia deve ter no máximo 5 MB.' })
          continue
        }

        const rawExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? ''
        const ext = rawExt && rawExt.length <= 5 ? rawExt : 'jpg'
        const path = `${userId}/${giftId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

        const { error } = await supabase.storage.from('gift-photos').upload(path, file, {
          cacheControl: '3600',
          upsert: false,
        })

        if (error) {
          setPhotoMessage({ type: 'error', text: 'Não foi possível enviar uma das fotografias. Tenta novamente.' })
          continue
        }

        const { data } = supabase.storage.from('gift-photos').getPublicUrl(path)
        if (data?.publicUrl) {
          uploaded.push({ src: data.publicUrl, caption: '' })
        }
      }

      if (uploaded.length > 0) {
        const nextPhotos = [...photos, ...uploaded]
        setPhotos(nextPhotos)
        await persistPhotos(
          nextPhotos,
          uploaded.length === 1
            ? 'Fotografia adicionada e guardada automaticamente!'
            : `${uploaded.length} fotografias adicionadas e guardadas automaticamente!`,
        )
      }
    } catch {
      setPhotoMessage({ type: 'error', text: 'Ocorreu um erro ao enviar a fotografia. Tenta novamente.' })
    } finally {
      setUploadingPhoto(false)
    }
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (!files.length) return

    setVideoMessage(null)
    const remaining = maxVideos - videos.length
    if (remaining <= 0) {
      setVideoMessage({ type: 'error', text: `Já atingiste o limite de ${maxVideos} vídeos deste pacote.` })
      return
    }

    const toUpload = files.slice(0, remaining)
    const allowed = ['video/mp4', 'video/webm', 'video/quicktime']

    setUploadingVideo(true)
    const uploaded: GiftVideo[] = []

    try {
      const supabase = createClient()
      for (const file of toUpload) {
        if (file.type && !allowed.includes(file.type)) {
          setVideoMessage({ type: 'error', text: 'Formato inválido. Usa MP4, WebM ou MOV.' })
          continue
        }
        if (file.size > 50 * 1024 * 1024) {
          setVideoMessage({ type: 'error', text: 'Cada vídeo deve ter no máximo 50 MB.' })
          continue
        }

        const rawExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? ''
        const ext = rawExt && rawExt.length <= 5 ? rawExt : 'mp4'
        const path = `${userId}/${giftId}/video-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`

        const { error } = await supabase.storage.from('gift-media').upload(path, file, {
          cacheControl: '3600',
          upsert: false,
        })

        if (error) {
          setVideoMessage({
            type: 'error',
            text: 'Não foi possível enviar o vídeo. Confirma se o bucket gift-media já foi criado no Supabase.',
          })
          continue
        }

        const { data } = supabase.storage.from('gift-media').getPublicUrl(path)
        if (data?.publicUrl) {
          uploaded.push({ src: data.publicUrl, caption: '' })
        }
      }

      if (uploaded.length > 0) {
        const nextVideos = [...videos, ...uploaded]
        setVideos(nextVideos)
        await persistVideos(
          nextVideos,
          uploaded.length === 1
            ? 'Vídeo adicionado e guardado automaticamente!'
            : `${uploaded.length} vídeos adicionados e guardados automaticamente!`,
        )
      }
    } catch {
      setVideoMessage({ type: 'error', text: 'Ocorreu um erro ao enviar o vídeo. Tenta novamente.' })
    } finally {
      setUploadingVideo(false)
    }
  }

  function updateCaption(index: number, caption: string) {
    setPhotos((prev) => prev.map((p, i) => (i === index ? { ...p, caption } : p)))
  }

  function updateVideoCaption(index: number, caption: string) {
    setVideos((prev) => prev.map((v, i) => (i === index ? { ...v, caption } : v)))
  }

  async function movePhoto(index: number, delta: -1 | 1) {
    const target = index + delta
    if (target < 0 || target >= photos.length) return
    const nextPhotos = [...photos]
    const [item] = nextPhotos.splice(index, 1)
    nextPhotos.splice(target, 0, item)
    setPhotos(nextPhotos)
    await persistPhotos(nextPhotos, 'Ordem das fotografias atualizada.')
  }

  async function removePhoto(index: number) {
    const nextPhotos = photos.filter((_, i) => i !== index)
    setPhotos(nextPhotos)
    await persistPhotos(nextPhotos, 'Fotografia removida.')
  }

  async function removeVideo(index: number) {
    const nextVideos = videos.filter((_, i) => i !== index)
    setVideos(nextVideos)
    await persistVideos(nextVideos, 'Vídeo removido.')
  }

  function addProgramItem() {
    setProgram((prev) => [...prev, { time: '', title: '', description: '' }])
  }

  function updateProgramItem(index: number, patch: Partial<GiftTimelineItem>) {
    setProgram((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  function removeProgramItem(index: number) {
    setProgram((prev) => prev.filter((_, i) => i !== index))
  }

  const uploadPhotoId = `gift-photos-${giftId}`
  const uploadVideoId = `gift-videos-${giftId}`
  const photoUploadDisabled = uploadingPhoto || photos.length >= maxPhotos
  const videoUploadDisabled = uploadingVideo || videos.length >= maxVideos

  const eventInfoPayload: GiftEventInfo = {
    ...eventInfo,
    maxGuestsPerInvite: eventInfo.maxGuestsPerInvite ?? 1,
    lockCompanions: eventInfo.lockCompanions ?? true,
    program: program.filter((item) => item.time.trim() && item.title.trim()),
  }

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-primary">
            {isWedding ? 'Personalização do convite' : 'Conteúdo do presente'}
          </h2>
          <p className="text-sm text-muted-foreground">
            As fotografias, vídeos e música guardam-se automaticamente.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-10 rounded-full px-4"
          render={<Link href={previewHref} />}
          nativeButton={false}
        >
          <Eye className="size-4" aria-hidden="true" />
          Pré-visualizar
        </Button>
      </div>

      {/* Photos uploader OUTSIDE main form for reliable mobile/iPhone/desktop handling */}
      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-primary">
              Fotografias ({photos.length}/{maxPhotos})
            </h3>
            <p className="text-xs text-muted-foreground">JPG, PNG, WebP ou GIF até 5 MB. A primeira aparece na capa.</p>
          </div>

          <label
            htmlFor={uploadPhotoId}
            aria-disabled={photoUploadDisabled}
            className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-medium transition hover:bg-muted ${
              photoUploadDisabled ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            {uploadingPhoto ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-4" aria-hidden="true" />
            )}
            {uploadingPhoto ? 'A enviar...' : 'Adicionar fotos'}
            <input
              id={uploadPhotoId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              disabled={photoUploadDisabled}
              onChange={handlePhotoUpload}
              className="sr-only"
            />
          </label>
        </div>

        {photoMessage && (
          <p
            role={photoMessage.type === 'error' ? 'alert' : 'status'}
            className={`flex items-center gap-1.5 text-xs font-medium ${
              photoMessage.type === 'error' ? 'text-destructive' : 'text-primary'
            }`}
          >
            {photoMessage.type === 'error' ? (
              <AlertCircle className="size-3.5 shrink-0" />
            ) : (
              <CheckCircle2 className="size-3.5 shrink-0" />
            )}
            {photoMessage.text}
          </p>
        )}

        {photos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
            Ainda não adicionaste fotografias.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {photos.map((photo, index) => (
              <li
                key={photo.src}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center"
              >
                <img
                  src={photo.src}
                  alt={photo.caption || `Foto ${index + 1}`}
                  className="size-20 shrink-0 rounded-lg bg-muted object-cover"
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
                    placeholder="Escreve uma legenda (opcional)"
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-accent"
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
      </section>

      {/* Videos uploader for Premium and Wedding packages */}
      {maxVideos > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                <Video className="size-4" aria-hidden="true" />
                Vídeos ({videos.length}/{maxVideos})
              </h3>
              <p className="text-xs text-muted-foreground">MP4, WebM ou MOV até 50 MB cada. Reproduzidos diretamente no convite.</p>
            </div>

            <label
              htmlFor={uploadVideoId}
              aria-disabled={videoUploadDisabled}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-medium transition hover:bg-muted ${
                videoUploadDisabled ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              {uploadingVideo ? <Loader2 className="size-4 animate-spin" /> : <Video className="size-4" />}
              {uploadingVideo ? 'A enviar...' : 'Adicionar vídeo'}
              <input
                id={uploadVideoId}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                disabled={videoUploadDisabled}
                onChange={handleVideoUpload}
                className="sr-only"
              />
            </label>
          </div>

          {videoMessage && (
            <p
              role={videoMessage.type === 'error' ? 'alert' : 'status'}
              className={`flex items-center gap-1.5 text-xs font-medium ${
                videoMessage.type === 'error' ? 'text-destructive' : 'text-primary'
              }`}
            >
              {videoMessage.type === 'error' ? <AlertCircle className="size-3.5 shrink-0" /> : <CheckCircle2 className="size-3.5 shrink-0" />}
              {videoMessage.text}
            </p>
          )}

          {videos.length > 0 && (
            <ul className="grid gap-3">
              {videos.map((video, index) => (
                <li key={video.src} className="flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3">
                  <video src={video.src} controls playsInline preload="metadata" className="aspect-video w-full rounded-lg bg-black" />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={video.caption ?? ''}
                      maxLength={140}
                      onChange={(e) => updateVideoCaption(index, e.target.value)}
                      placeholder="Legenda do vídeo (opcional)"
                      className="h-10 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-accent"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeVideo(index)}
                      aria-label="Remover vídeo"
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Music picker (Library + Spotify/YouTube Link + Device Upload) */}
      {(hasMusic || isWedding) && (
        <MusicPicker
          giftId={giftId}
          userId={userId}
          value={music}
          onChange={handleMusicChange}
          onNotify={(type, text) =>
            setPopup({
              id: Date.now(),
              type: type === 'error' ? 'error' : 'success',
              title: type === 'error' ? 'Aviso de música' : 'Música atualizada!',
              message: text,
              previewHref: type === 'ok' ? previewHref : undefined,
              previewLabel: 'Pré-visualizar',
            })
          }
        />
      )}

      {/* Main form */}
      <form action={action} className="flex flex-col gap-6">
        <input type="hidden" name="photosJson" value={JSON.stringify(photos)} />
        <input type="hidden" name="videosJson" value={JSON.stringify(videos)} />
        <input type="hidden" name="musicJson" value={JSON.stringify(music)} />
        <input type="hidden" name="customizationJson" value={JSON.stringify(customization)} />
        <input type="hidden" name="coupleStoryJson" value={JSON.stringify(coupleStory)} />
        <input type="hidden" name="eventInfoJson" value={JSON.stringify(eventInfoPayload)} />
        <input type="hidden" name="rsvpEnabled" value={rsvpEnabled ? 'true' : 'false'} />

        {state?.error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{state.error}</span>
          </div>
        )}
        {state?.ok && (
          <div role="status" className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-secondary/70 px-4 py-3 text-sm text-primary">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>{state.ok}</span>
          </div>
        )}

        {/* Theme, Colors, Fonts & Animations */}
        <div className="flex flex-col gap-4 rounded-2xl border border-border bg-background/60 p-4">
          <div className="flex items-center gap-2">
            <Palette className="size-4 text-primary" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-primary">Tema, cores, fontes e animações</h3>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Modelo / Tema
              <select
                value={templateSlug}
                disabled={changingTemplate}
                onChange={(e) => handleTemplateChange(e.target.value)}
                className={inputClass}
              >
                {availableTemplates.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Estilo da fonte
              <select
                value={customization.fontStyle ?? 'serif'}
                onChange={(e) =>
                  setCustomization((prev) => ({ ...prev, fontStyle: e.target.value as GiftFontStyle }))
                }
                className={inputClass}
              >
                <option value="serif">Clássica (Cormorant Serif)</option>
                <option value="editorial">Editorial Itálica</option>
                <option value="sans">Moderna (Manrope Sans)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Animações
              <select
                value={customization.animationStyle ?? 'classic'}
                onChange={(e) =>
                  setCustomization((prev) => ({ ...prev, animationStyle: e.target.value as GiftAnimationStyle }))
                }
                className={inputClass}
              >
                <option value="classic">Clássica</option>
                <option value="romantic">Romântica (corações e brilho)</option>
                <option value="celebration">Celebração (confetes ao abrir)</option>
                <option value="minimal">Minimalista (sem efeitos)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Organização da galeria
              <select
                value={customization.galleryLayout ?? 'editorial'}
                onChange={(e) =>
                  setCustomization((prev) => ({ ...prev, galleryLayout: e.target.value as GiftGalleryLayout }))
                }
                className={inputClass}
              >
                <option value="editorial">Editorial (fotos grandes)</option>
                <option value="grid">Grelha organizada (2–3 colunas)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Cor principal
              <input
                type="color"
                value={customization.primaryColor || '#741F3D'}
                onChange={(e) => setCustomization((prev) => ({ ...prev, primaryColor: e.target.value }))}
                className="h-11 w-full cursor-pointer rounded-xl border border-input bg-background p-1"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Cor de destaque
              <input
                type="color"
                value={customization.accentColor || '#C6A56B'}
                onChange={(e) => setCustomization((prev) => ({ ...prev, accentColor: e.target.value }))}
                className="h-11 w-full cursor-pointer rounded-xl border border-input bg-background p-1"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Fundo
              <input
                type="color"
                value={customization.backgroundColor || '#FBF6EC'}
                onChange={(e) => setCustomization((prev) => ({ ...prev, backgroundColor: e.target.value }))}
                className="h-11 w-full cursor-pointer rounded-xl border border-input bg-background p-1"
              />
            </label>
          </div>
        </div>

        {/* Core text fields */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {isWedding ? 'De (nomes dos noivos)' : 'De (o teu nome)'}
            <input name="senderName" defaultValue={initialContent.senderName} required maxLength={60} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Para (quem recebe)
            <input name="recipientName" defaultValue={initialContent.recipientName} required maxLength={60} className={inputClass} />
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Título principal
          <input name="title" defaultValue={initialContent.title} required maxLength={100} className={inputClass} />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Mensagem do envelope (antes de abrir)
          <textarea
            name="openingMessage"
            defaultValue={initialContent.openingMessage}
            maxLength={300}
            rows={2}
            className="min-h-20 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-3 focus:ring-ring/25"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {isWedding ? 'Mensagem especial dos noivos' : 'A tua carta'}
          <textarea name="letter" defaultValue={initialContent.letter} maxLength={4000} rows={5} className={textareaClass} />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Assinatura
            <input name="signature" defaultValue={initialContent.signature} maxLength={80} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Mensagem final
            <input name="closingMessage" defaultValue={initialContent.closingMessage} maxLength={300} className={inputClass} />
          </label>
        </div>

        {/* Wedding-specific: Couple Story & Event Info */}
        {isWedding && (
          <>
            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-background/60 p-4">
              <div className="flex items-center gap-2">
                <Heart className="size-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-primary">História do casal</h3>
              </div>
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                Como se conheceram
                <textarea
                  value={coupleStory.howWeMet ?? ''}
                  maxLength={1200}
                  onChange={(e) => setCoupleStory((prev) => ({ ...prev, howWeMet: e.target.value }))}
                  placeholder="Conta como os vossos caminhos se cruzaram..."
                  className={textareaClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                Como começou o relacionamento
                <textarea
                  value={coupleStory.howItStarted ?? ''}
                  maxLength={1200}
                  onChange={(e) => setCoupleStory((prev) => ({ ...prev, howItStarted: e.target.value }))}
                  placeholder="O primeiro encontro, o pedido ou quando souberam que era para sempre..."
                  className={textareaClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                Momentos especiais
                <textarea
                  value={coupleStory.specialMoments ?? ''}
                  maxLength={1200}
                  onChange={(e) => setCoupleStory((prev) => ({ ...prev, specialMoments: e.target.value }))}
                  placeholder="Viagens, conquistas e memórias inesquecíveis..."
                  className={textareaClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                Mensagem dos noivos aos convidados
                <textarea
                  value={coupleStory.messageToGuests ?? ''}
                  maxLength={1200}
                  onChange={(e) => setCoupleStory((prev) => ({ ...prev, messageToGuests: e.target.value }))}
                  placeholder="Agradece a quem vai celebrar convosco..."
                  className={textareaClass}
                />
              </label>
            </div>

            <div className="flex flex-col gap-4 rounded-2xl border border-border bg-background/60 p-4">
              <div className="flex items-center gap-2">
                <Calendar className="size-4 text-primary" aria-hidden="true" />
                <h3 className="text-sm font-semibold text-primary">Informações do evento</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
                  Nome dos noivos
                  <input
                    type="text"
                    value={eventInfo.coupleNames ?? ''}
                    maxLength={100}
                    onChange={(e) => setEventInfo((prev) => ({ ...prev, coupleNames: e.target.value }))}
                    placeholder="Ex.: Nádia & Carlos"
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                  Data do casamento
                  <input
                    type="date"
                    value={eventInfo.weddingDate ?? ''}
                    onChange={(e) => setEventInfo((prev) => ({ ...prev, weddingDate: e.target.value }))}
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                  Hora
                  <input
                    type="time"
                    value={eventInfo.weddingTime ?? ''}
                    onChange={(e) => setEventInfo((prev) => ({ ...prev, weddingTime: e.target.value }))}
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                  Local da cerimónia
                  <input
                    type="text"
                    value={eventInfo.ceremonyVenue ?? ''}
                    maxLength={160}
                    onChange={(e) => setEventInfo((prev) => ({ ...prev, ceremonyVenue: e.target.value }))}
                    placeholder="Ex.: Capela de Santo António"
                    className={inputClass}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                  Local da recepção
                  <input
                    type="text"
                    value={eventInfo.receptionVenue ?? ''}
                    maxLength={160}
                    onChange={(e) => setEventInfo((prev) => ({ ...prev, receptionVenue: e.target.value }))}
                    placeholder="Ex.: Jardins da Costa do Sol"
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
                  Endereço completo
                  <input
                    type="text"
                    value={eventInfo.address ?? ''}
                    maxLength={240}
                    onChange={(e) => setEventInfo((prev) => ({ ...prev, address: e.target.value }))}
                    placeholder="Ex.: Av. da Marginal, Maputo"
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
                  Link do Google Maps (opcional)
                  <input
                    type="url"
                    value={eventInfo.mapsUrl ?? ''}
                    maxLength={500}
                    onChange={(e) => setEventInfo((prev) => ({ ...prev, mapsUrl: e.target.value }))}
                    placeholder="https://maps.app.goo.gl/..."
                    className={inputClass}
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground sm:col-span-2">
                  Código de vestimenta (Dress Code)
                  <input
                    type="text"
                    value={eventInfo.dressCode ?? ''}
                    maxLength={160}
                    onChange={(e) => setEventInfo((prev) => ({ ...prev, dressCode: e.target.value }))}
                    placeholder="Ex.: Traje formal em tons pastel"
                    className={inputClass}
                  />
                </label>
              </div>

              <div className="flex flex-col gap-2.5 border-t border-border pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-primary">Programa do evento</span>
                  <Button type="button" variant="outline" size="sm" onClick={addProgramItem} className="h-8 rounded-full px-3 text-xs">
                    <Plus className="size-3.5" />
                    Adicionar momento
                  </Button>
                </div>
                {program.map((item, idx) => (
                  <div key={idx} className="grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-[110px_1fr_auto]">
                    <input
                      type="text"
                      value={item.time}
                      maxLength={20}
                      onChange={(e) => updateProgramItem(idx, { time: e.target.value })}
                      placeholder="14:30"
                      className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-accent"
                    />
                    <div className="flex flex-col gap-1.5">
                      <input
                        type="text"
                        value={item.title}
                        maxLength={80}
                        onChange={(e) => updateProgramItem(idx, { title: e.target.value })}
                        placeholder="Atividade (ex.: Cerimónia)"
                        className="h-10 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-accent"
                      />
                      <input
                        type="text"
                        value={item.description ?? ''}
                        maxLength={160}
                        onChange={(e) => updateProgramItem(idx, { description: e.target.value })}
                        placeholder="Descrição curta (opcional)"
                        className="h-9 rounded-lg border border-input bg-background px-3 text-xs outline-none focus:border-accent"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeProgramItem(idx)}
                      aria-label="Remover momento"
                      className="self-start text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
                <span className="font-medium text-foreground">Ativar confirmação de presença (RSVP) no convite</span>
                <input
                  type="checkbox"
                  checked={rsvpEnabled}
                  onChange={(e) => setRsvpEnabled(e.target.checked)}
                  className="size-5 accent-primary"
                />
              </label>

              {rsvpEnabled && (
                <div className="grid gap-3 rounded-xl border border-primary/15 bg-secondary/30 p-3.5 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
                    Número de convidados por convite
                    <select
                      value={eventInfo.maxGuestsPerInvite ?? 1}
                      onChange={(e) =>
                        setEventInfo((prev) => ({
                          ...prev,
                          maxGuestsPerInvite: Number(e.target.value),
                        }))
                      }
                      className={inputClass}
                    >
                      {Array.from({ length: 11 }, (_, idx) => {
                        const n = idx + 1
                        return (
                          <option key={n} value={n}>
                            {n === 1 ? '1 pessoa (apenas o convidado)' : `${n} pessoas (convidado + ${n - 1})`}
                          </option>
                        )
                      })}
                    </select>
                  </label>

                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-foreground">
                      Impedir convidados de escolher acompanhantes (valor fixo)
                    </span>
                    <input
                      type="checkbox"
                      checked={eventInfo.lockCompanions ?? true}
                      onChange={(e) =>
                        setEventInfo((prev) => ({
                          ...prev,
                          lockCompanions: e.target.checked,
                        }))
                      }
                      className="size-5 shrink-0 accent-primary"
                    />
                  </label>
                </div>
              )}
            </div>
          </>
        )}

        {/* Standard countdown section */}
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
              <input type="date" name="specialDate" defaultValue={initialContent.specialDate ?? ''} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Modo
              <select name="counterMode" defaultValue={initialContent.counterMode ?? 'since'} className={inputClass}>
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

        <Button
          type="submit"
          disabled={pending || uploadingPhoto || uploadingVideo || changingTemplate}
          className="h-12 rounded-full text-sm font-semibold"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saveButtonLabel ?? 'Guardar alterações'}
        </Button>
      </form>

      <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
    </div>
  )
}
