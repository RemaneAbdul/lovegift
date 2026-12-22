'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useActionState, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  ImagePlus,
  Loader2,
  Music,
  ListMusic,
  Video,
  Save,
  Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeedbackPopup, type FeedbackPopupData } from '@/components/ui/feedback-popup'
import { DeleteGiftButton } from '@/components/gifts/delete-gift-button'
import { saveGiftPhotos, updateGiftContent, type ActionState } from '@/lib/gifts/actions'
import { createClient } from '@/lib/supabase/client'
import type { GiftContent, GiftPhoto, GiftVideo } from '@/types/gift'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

const textareaClass =
  'min-h-28 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-3 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

export function GiftEditor({
  giftId,
  userId,
  initialContent,
  maxPhotos,
  maxVideos,
  hasCountdown,
}: {
  giftId: string
  userId: string
  initialContent: GiftContent
  maxPhotos: number
  maxVideos: number
  hasCountdown: boolean
}) {
  const boundAction = updateGiftContent.bind(null, giftId)
  const [state, action, pending] = useActionState<ActionState, FormData>(boundAction, undefined)
  const [videos, setVideos] = useState<GiftVideo[]>(Array.isArray(initialContent?.videos) ? initialContent.videos : [])
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [photos, setPhotos] = useState<GiftPhoto[]>(Array.isArray(initialContent?.photos) ? initialContent.photos : [])
  const [uploading, setUploading] = useState(false)
  const [musicUrl, setMusicUrl] = useState(initialContent.musicUrl ?? '')
  const [musicLink, setMusicLink] = useState('')
  const [uploadingMusic, setUploadingMusic] = useState(false)
  const [photoMessage, setPhotoMessage] = useState<{ type: 'error' | 'ok'; text: string } | null>(null)
  const [popup, setPopup] = useState<FeedbackPopupData | null>(null)

  const previewHref = `/conta/presentes/${giftId}/preview`

  useEffect(() => {
    if (state?.ok) {
      setPopup({
        id: Date.now(),
        type: 'success',
        title: 'Alterações guardadas!',
        message: state.ok,
        previewHref,
        previewLabel: 'Pré-visualizar',
      })
    } else if (state?.error) {
      setPopup({
        id: Date.now(),
        type: 'error',
        title: 'Erro ao guardar',
        message: state.error,
      })
    }
  }, [state, previewHref])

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

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (!files.length) return

    setPhotoMessage(null)
    const remaining = maxPhotos - photos.length
    if (remaining <= 0) {
      setPhotoMessage({
        type: 'error',
        text: `Já atingiste o limite de ${maxPhotos} fotografias deste pacote.`,
      })
      return
    }

    const toUpload = files.slice(0, remaining)
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

    setUploading(true)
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
      setUploading(false)
    }
  }

  function updateCaption(index: number, caption: string) {
    setPhotos((prev) => prev.map((p, i) => (i === index ? { ...p, caption } : p)))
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

  async function handleMusicChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    const allowed = ['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm']
    if (!allowed.includes(file.type)) { setPhotoMessage({ type: 'error', text: 'Formato não suportado. Usa MP3, M4A, AAC, OGG, WAV ou WebM.' }); return }
    if (file.size > 10 * 1024 * 1024) { setPhotoMessage({ type: 'error', text: 'A música deve ter no máximo 10 MB.' }); return }
    setUploadingMusic(true)
    try {
      const supabase = createClient()
      const rawExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? 'mp3'
      const ext = rawExt && rawExt.length <= 5 ? rawExt : 'mp3'
      const objectPath = `${userId}/${giftId}/background-${Date.now()}.${ext}`
      const { error } = await supabase.storage.from('gift-audio').upload(objectPath, file, { cacheControl: '31536000', upsert: true, contentType: file.type })
      if (error) throw error
      const { data } = supabase.storage.from('gift-audio').getPublicUrl(objectPath)
      setMusicUrl(data.publicUrl)
      setPhotoMessage({ type: 'ok', text: 'Música carregada. Clica em Guardar alterações para a incluir no presente.' })
    } catch { setPhotoMessage({ type: 'error', text: 'Não foi possível carregar a música. Tenta novamente.' }) }
    finally { setUploadingMusic(false) }
  }

  function chooseLibraryMusic(url: string, title: string) {
    setMusicUrl(url)
    setMusicLink('')
    setPhotoMessage({ type: 'ok', text: `“${title}” seleccionada. Guarda as alterações para a incluir no presente.` })
  }

  function addMusicByLink() {
    const raw = musicLink.trim()
    try {
      const parsed = new URL(raw)
      if (parsed.protocol !== 'https:') throw new Error('O link deve utilizar HTTPS.')

      const host = parsed.hostname.toLowerCase().replace(/^www\\./, '')
      let videoId: string | null = null
      if (host === 'youtu.be') videoId = parsed.pathname.split('/').filter(Boolean)[0] ?? null
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
        if (parsed.pathname === '/watch') videoId = parsed.searchParams.get('v')
        else if (/^\\/(shorts|embed|live)\\//.test(parsed.pathname)) videoId = parsed.pathname.split('/')[2] ?? null
      }

      if (videoId) {
        if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) throw new Error('Não foi possível identificar o vídeo. Cola um link normal do YouTube.')
        setMusicUrl(`https://www.youtube.com/watch?v=${videoId}`)
        setPhotoMessage({ type: 'ok', text: 'Link do YouTube adicionado. O vídeo será reproduzido num pequeno leitor dentro do presente. Guarda as alterações.' })
        return
      }

      const blockedHosts = ['spotify.com', 'soundcloud.com', 'tiktok.com', 'instagram.com', 'facebook.com']
      if (blockedHosts.some((blocked) => host === blocked || host.endsWith(`.${blocked}`))) {
        throw new Error('Esta plataforma não permite incorporar esta música. Usa um link do YouTube ou um link HTTPS directo para um ficheiro de áudio.')
      }
      setMusicUrl(parsed.toString())
      setPhotoMessage({ type: 'ok', text: 'Link de áudio adicionado. Testa a reprodução e guarda as alterações.' })
    } catch (error) {
      setPhotoMessage({ type: 'error', text: error instanceof Error ? error.message : 'Indica um link HTTPS válido.' })
    }
  }

  async function handleVideoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (!files.length) return
    if (videos.length + files.length > maxVideos) { setPhotoMessage({ type: 'error', text: `O teu pacote permite no máximo ${maxVideos} vídeos.` }); return }
    setUploadingVideo(true)
    try {
      const supabase = createClient()
      const next = [...videos]
      for (const file of files) {
        if (!['video/mp4','video/webm','video/quicktime'].includes(file.type)) throw new Error('Formato inválido. Usa MP4, WebM ou MOV.')
        if (file.size > 50 * 1024 * 1024) throw new Error('Cada vídeo deve ter no máximo 50 MB.')
        const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g,'') || 'mp4'
        const objectPath = `${userId}/${giftId}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`
        const { error } = await supabase.storage.from('gift-videos').upload(objectPath,file,{cacheControl:'31536000',upsert:false,contentType:file.type})
        if (error) throw error
        const { data } = supabase.storage.from('gift-videos').getPublicUrl(objectPath)
        next.push({src:data.publicUrl,caption:''})
      }
      setVideos(next)
      setPhotoMessage({type:'ok',text:'Vídeo(s) carregado(s). Guarda as alterações para publicar.'})
    } catch (error) { setPhotoMessage({type:'error',text:error instanceof Error ? error.message : 'Não foi possível carregar o vídeo.'}) }
    finally { setUploadingVideo(false) }
  }

  const uploadInputId = `gift-photos-${giftId}`
  const uploadDisabled = uploading || photos.length >= maxPhotos

  return (
    <div className="flex flex-col gap-6 rounded-3xl border border-border bg-card p-6 shadow-sm md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-primary">Conteúdo do presente</h2>
          <p className="text-sm text-muted-foreground">Edita textos, datas e fotografias — as fotos são guardadas automaticamente.</p>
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
        <DeleteGiftButton giftId={giftId} giftTitle={initialContent.title} compact />
      </div>

      {/* Photo uploader lives OUTSIDE the main form for reliable file handling across all browsers */}
      {maxVideos > 0 && <section className="flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4">
        <div className="flex items-center gap-2"><Video className="size-5 text-primary" /><div><h3 className="text-sm font-semibold text-primary">Vídeos ({videos.length}/{maxVideos})</h3><p className="text-xs text-muted-foreground">MP4, WebM ou MOV. Até 50 MB por vídeo.</p></div></div>
        <label className="inline-flex h-10 w-fit cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium hover:bg-muted">{uploadingVideo ? <Loader2 className="size-4 animate-spin" /> : <Video className="size-4" />}{uploadingVideo ? "A carregar..." : "Adicionar vídeo"}<input type="file" accept="video/mp4,video/webm,video/quicktime" multiple disabled={uploadingVideo || videos.length >= maxVideos} onChange={handleVideoChange} className="sr-only" /></label>
        {videos.map((video,index) => <div key={video.src} className="flex flex-col gap-2 rounded-xl border border-border p-3"><video controls preload="metadata" src={video.src} className="max-h-64 w-full rounded-lg" /><button type="button" onClick={() => setVideos(current => current.filter((_,i) => i !== index))} className="self-start text-xs text-destructive hover:underline">Remover vídeo</button></div>)}
      </section>}

      <section className="flex flex-col gap-3 rounded-2xl border border-border bg-background/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-primary">
              Fotografias ({photos.length}/{maxPhotos})
            </h3>
            <p className="text-xs text-muted-foreground">JPG, PNG, WebP ou GIF até 5 MB cada. A primeira aparece na capa.</p>
          </div>

          <label
            htmlFor={uploadInputId}
            aria-disabled={uploadDisabled}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-4 text-sm font-medium transition hover:bg-muted ${
              uploadDisabled ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            {uploading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="size-4" aria-hidden="true" />
            )}
            {uploading ? 'A enviar...' : 'Adicionar fotos'}
            <input
              id={uploadInputId}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              disabled={uploadDisabled}
              onChange={handleFileChange}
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
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            {photoMessage.text}
          </p>
        )}

        {photos.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
            Ainda não adicionaste fotografias. Clica em <strong>Adicionar fotos</strong> acima.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {photos.map((photo, index) => (
              <li
                key={photo.src}
                className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center"
              >
                <Image
                  src={photo.src}
                  alt={photo.caption || `Foto ${index + 1}`}
                  width={80}
                  height={80}
                  sizes="80px"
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
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-background/60 p-4">
        <div className="flex items-center gap-2">
          <Music className="size-5 text-primary" aria-hidden="true" />
          <div><h3 className="text-sm font-semibold text-primary">Música de fundo</h3><p className="text-xs text-muted-foreground">Escolhe uma música da biblioteca, cola um link directo ou carrega um ficheiro do teu dispositivo.</p></div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold"><ListMusic className="size-4 text-primary" /> Biblioteca LOVEGIFT</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { title: 'Piano — To Be Free', mood: 'Piano romântico · 45 segundos', url: 'https://commons.wikimedia.org/wiki/Special:Redirect/file/03may2020-tobefree.mp3', credit: 'Tobias ToBeFree Frei · CC BY-SA 4.0' },
              { title: 'Tango Romantic', mood: 'Instrumental romântico · 1:34', url: 'https://commons.wikimedia.org/wiki/Special:Redirect/file/%28NO%20COPYRIGHT%20MUSIC%29%20Tango%20Romantic%20-%20PeriTune.opus', credit: 'PeriTune · CC BY 4.0' },
            ].map((track) => (
              <div key={track.title} className={`flex flex-col gap-2 rounded-xl border p-3 ${musicUrl === track.url ? 'border-primary bg-primary/5' : 'border-border bg-card'}`}>
                <div><p className="text-sm font-medium">{track.title}</p><p className="text-xs text-muted-foreground">{track.mood}</p><p className="text-[11px] text-muted-foreground">Crédito: {track.credit}</p></div>
                <button type="button" onClick={() => chooseLibraryMusic(track.url, track.title)} className="self-start rounded-full border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">{musicUrl === track.url ? 'Seleccionada' : 'Usar esta música'}</button>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">As músicas da biblioteca são disponibilizadas por fontes externas com licenças indicadas. A reprodução depende da disponibilidade dessas fontes.</p>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <label className="text-sm font-semibold" htmlFor="gift-music-link">YouTube ou link de áudio</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="gift-music-link" type="url" inputMode="url" value={musicLink} onChange={(e) => setMusicLink(e.target.value)} placeholder="Cola aqui o link de uma música do YouTube ou um MP3" className={inputClass} />
            <Button type="button" variant="outline" onClick={addMusicByLink} disabled={!musicLink.trim()} className="shrink-0">Usar link</Button>
          </div>
          <p className="text-xs text-muted-foreground">Aceitamos links de vídeos, Shorts e YouTube Music. O YouTube aparece num pequeno leitor dentro do presente. Também podes usar links HTTPS directos para ficheiros MP3/M4A. Outros serviços podem não permitir incorporação.</p>
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <label className="text-sm font-semibold">Carregar música do dispositivo</label>
          <p className="text-xs text-muted-foreground">Continua disponível em Android, iPhone e computador. No iPhone, escolhe o ficheiro através da aplicação Ficheiros.</p>
          <label className="inline-flex h-10 w-fit cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium hover:bg-muted">
            {uploadingMusic ? <Loader2 className="size-4 animate-spin" /> : <Music className="size-4" />}{uploadingMusic ? "A carregar música..." : "Escolher ficheiro"}
            <input type="file" accept="audio/mpeg,audio/mp4,audio/aac,audio/ogg,audio/wav,audio/webm,.mp3,.m4a,.aac,.ogg,.wav,.webm" disabled={uploadingMusic} onChange={handleMusicChange} className="sr-only" />
          </label>
        </div>
        {musicUrl ? <div className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-card p-3"><p className="text-xs font-medium text-primary">Música seleccionada — pré-visualização</p>{(() => { const parsed = (() => { try { return new URL(musicUrl) } catch { return null } })(); const host = parsed?.hostname.toLowerCase().replace(/^www\\./, '') ?? ''; let id = host === 'youtu.be' ? parsed?.pathname.split('/').filter(Boolean)[0] : (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') ? (parsed?.pathname === '/watch' ? parsed.searchParams.get('v') : parsed?.pathname.split('/')[2]) : null; return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? <iframe title="Pré-visualização da música do YouTube" src={`https://www.youtube-nocookie.com/embed/${id}`} className="aspect-video w-full rounded-lg" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : <audio controls preload="none" src={musicUrl} className="w-full" /> })()}<button type="button" onClick={() => setMusicUrl("")} className="self-start text-xs font-medium text-destructive hover:underline">Remover música</button></div> : <p className="text-xs text-muted-foreground">Ainda não foi adicionada música. A opção é facultativa.</p>}
      </section>

      <form action={action} className="flex flex-col gap-5">
        <input type="hidden" name="photosJson" value={JSON.stringify(photos)} />
        <input type="hidden" name="musicUrl" value={musicUrl} />
        <input type="hidden" name="videosJson" value={JSON.stringify(videos)} />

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

        <Button type="submit" disabled={pending || uploading || uploadingMusic || uploadingVideo} className="h-12 rounded-full text-sm font-semibold">
          {pending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          Guardar alterações
        </Button>
      </form>

      <FeedbackPopup data={popup} onClose={() => setPopup(null)} />
    </div>
  )
}
