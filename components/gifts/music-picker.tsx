'use client'

import { useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, Link2, Loader2, Music2, Pause, Play, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getLibraryTrack, loveGiftMusicLibrary } from '@/config/music-library'
import { parseAuthorizedMusicLink } from '@/lib/music'
import { createClient } from '@/lib/supabase/client'
import type { GiftMusic, GiftMusicMode } from '@/types/gift'

const inputClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-3 focus:ring-ring/25'

function midiToFreq(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export function MusicPicker({
  giftId,
  userId,
  value,
  onChange,
  onNotify,
}: {
  giftId: string
  userId: string
  value: GiftMusic
  onChange: (next: GiftMusic, autoSave?: boolean) => Promise<void> | void
  onNotify?: (type: 'error' | 'ok', text: string) => void
}) {
  const [tab, setTab] = useState<GiftMusicMode>(value.mode === 'none' ? 'library' : value.mode)
  const [linkDraft, setLinkDraft] = useState(value.mode === 'link' ? value.url ?? '' : '')
  const [linkTitle, setLinkTitle] = useState(value.mode === 'link' ? value.title ?? '' : '')
  const [linkError, setLinkError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const previewCtxRef = useRef<AudioContext | null>(null)
  const previewTimerRef = useRef<number | null>(null)

  function stopPreview() {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current)
      previewTimerRef.current = null
    }
    if (previewCtxRef.current) {
      previewCtxRef.current.close().catch(() => {})
      previewCtxRef.current = null
    }
    setPreviewId(null)
  }

  function togglePreviewTrack(trackId: string) {
    if (previewId === trackId) {
      stopPreview()
      return
    }
    stopPreview()
    const track = getLibraryTrack(trackId)
    if (!track) return
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    previewCtxRef.current = ctx
    const master = ctx.createGain()
    master.gain.setValueAtTime(0.14, ctx.currentTime)
    master.connect(ctx.destination)

    const beatSec = 60 / track.bpm
    let t = ctx.currentTime + 0.03
    for (const [midi, beats] of track.melody.slice(0, 10)) {
      const dur = beats * beatSec
      if (midi > 0) {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = track.waveform
        osc.frequency.setValueAtTime(midiToFreq(midi), t)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.45, t + 0.04)
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.12, dur * 0.95))
        osc.connect(g)
        g.connect(master)
        osc.start(t)
        osc.stop(t + dur)
      }
      t += dur
    }

    setPreviewId(trackId)
    previewTimerRef.current = window.setTimeout(() => stopPreview(), (t - ctx.currentTime + 0.2) * 1000)
  }

  async function selectLibraryTrack(trackId: string) {
    const track = getLibraryTrack(trackId)
    if (!track) return
    await onChange(
      {
        mode: 'library',
        trackId: track.id,
        title: track.title,
        artist: track.artist,
      },
      true,
    )
  }

  async function applyLink() {
    setLinkError(null)
    const parsed = parseAuthorizedMusicLink(linkDraft)
    if (!parsed) {
      setLinkError('Cola um link válido do Spotify (open.spotify.com) ou YouTube (youtube.com / youtu.be).')
      return
    }
    await onChange(
      {
        mode: 'link',
        url: linkDraft.trim(),
        title: linkTitle.trim() || `Música no ${parsed.label}`,
        artist: parsed.label,
      },
      true,
    )
  }

  async function handleAudioUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return

    setUploadError(null)
    const allowed = [
      'audio/mpeg',
      'audio/mp3',
      'audio/mp4',
      'audio/x-m4a',
      'audio/aac',
      'audio/wav',
      'audio/x-wav',
      'audio/ogg',
      'audio/webm',
    ]
    if (file.type && !allowed.includes(file.type)) {
      setUploadError('Formato inválido. Usa MP3, M4A, WAV ou OGG.')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('O ficheiro de áudio deve ter no máximo 15 MB.')
      return
    }

    setUploading(true)
    try {
      const supabase = createClient()
      const rawExt = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ?? ''
      const ext = rawExt && rawExt.length <= 5 ? rawExt : 'mp3'
      const path = `${userId}/${giftId}/audio-${Date.now()}.${ext}`

      const { error } = await supabase.storage.from('gift-media').upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      })

      if (error) {
        const msg =
          'Não foi possível enviar o áudio. Confirma se o bucket gift-media já foi criado no Supabase (migração 20261222_wedding_music_rsvp.sql).'
        setUploadError(msg)
        onNotify?.('error', msg)
        return
      }

      const { data } = supabase.storage.from('gift-media').getPublicUrl(path)
      if (data?.publicUrl) {
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').slice(0, 80) || 'Música do dispositivo'
        await onChange(
          {
            mode: 'device',
            url: data.publicUrl,
            title: cleanTitle,
            artist: 'Áudio enviado',
          },
          true,
        )
      }
    } catch {
      setUploadError('Ocorreu um erro ao enviar o áudio. Tenta novamente.')
    } finally {
      setUploading(false)
    }
  }

  const audioInputId = `gift-audio-${giftId}`
  const parsedLinkPreview = parseAuthorizedMusicLink(linkDraft)

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Music2 className="size-4 text-primary" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-primary">Música de fundo</h3>
            <p className="text-xs text-muted-foreground">
              Escolhe da biblioteca LOVEGIFT, cola um link Spotify/YouTube ou envia do teu dispositivo.
            </p>
          </div>
        </div>
        {value.mode !== 'none' && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              stopPreview()
              onChange({ mode: 'none' }, true)
            }}
            className="h-8 rounded-full px-3 text-xs text-destructive hover:bg-destructive/10"
          >
            <X className="size-3.5" />
            Remover música
          </Button>
        )}
      </div>

      {value.mode !== 'none' && (
        <div className="flex items-center gap-2 rounded-xl border border-primary/20 bg-secondary/50 px-3 py-2 text-xs text-primary">
          <CheckCircle2 className="size-4 shrink-0" />
          <span className="truncate">
            Ativa: <strong>{value.title || 'Música selecionada'}</strong>
            {value.artist ? ` · ${value.artist}` : ''}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {([
          { id: 'library' as const, label: 'Biblioteca LOVEGIFT', icon: Music2 },
          { id: 'link' as const, label: 'Link Spotify / YouTube', icon: Link2 },
          { id: 'device' as const, label: 'Do dispositivo', icon: Upload },
        ]).map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                  : 'border-border bg-card text-foreground/80 hover:border-accent'
              }`}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              {item.label}
            </button>
          )
        })}
      </div>

      {tab === 'library' && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {loveGiftMusicLibrary.map((track) => {
            const selected = value.mode === 'library' && value.trackId === track.id
            const isPreviewing = previewId === track.id
            return (
              <li
                key={track.id}
                className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                  selected ? 'border-primary bg-secondary/70' : 'border-border bg-card'
                }`}
              >
                <button
                  type="button"
                  onClick={() => togglePreviewTrack(track.id)}
                  aria-label={isPreviewing ? `Parar prévia de ${track.title}` : `Ouvir prévia de ${track.title}`}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition hover:bg-primary/20"
                >
                  {isPreviewing ? <Pause className="size-4" /> : <Play className="size-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => selectLibraryTrack(track.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-semibold text-foreground">{track.title}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{track.moodLabel}</p>
                </button>
                <Button
                  type="button"
                  size="sm"
                  variant={selected ? 'default' : 'outline'}
                  onClick={() => selectLibraryTrack(track.id)}
                  className="h-8 shrink-0 rounded-full px-3 text-xs"
                >
                  {selected ? 'Usada' : 'Usar'}
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      {tab === 'link' && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5">
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Link do Spotify ou YouTube
            <input
              type="url"
              value={linkDraft}
              onChange={(e) => {
                setLinkDraft(e.target.value)
                setLinkError(null)
              }}
              placeholder="https://open.spotify.com/track/... ou https://youtu.be/..."
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
            Nome da música (opcional)
            <input
              type="text"
              maxLength={80}
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              placeholder="Ex.: A nossa música"
              className={inputClass}
            />
          </label>
          {linkError && (
            <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle className="size-3.5 shrink-0" />
              {linkError}
            </p>
          )}
          {parsedLinkPreview && (
            <p className="text-xs text-primary">
              Link autorizado reconhecido: <strong>{parsedLinkPreview.label}</strong>
            </p>
          )}
          <Button type="button" onClick={applyLink} className="h-10 rounded-full text-xs font-semibold">
            Guardar link de música
          </Button>
        </div>
      )}

      {tab === 'device' && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-center">
          <p className="text-xs text-muted-foreground">
            Carrega uma música do teu telemóvel, iPhone, tablet ou computador (MP3, M4A, WAV ou OGG até 15 MB).
          </p>
          <label
            htmlFor={audioInputId}
            className={`mx-auto inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-primary bg-primary/5 px-5 text-sm font-semibold text-primary transition hover:bg-primary/10 ${
              uploading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            {uploading ? 'A enviar áudio...' : 'Escolher música do dispositivo'}
            <input
              id={audioInputId}
              type="file"
              accept="audio/mpeg,audio/mp3,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/ogg,audio/webm,.mp3,.m4a,.wav,.ogg"
              disabled={uploading}
              onChange={handleAudioUpload}
              className="sr-only"
            />
          </label>
          {uploadError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {uploadError}
            </p>
          )}
          {value.mode === 'device' && value.url && (
            <audio src={value.url} controls playsInline className="mx-auto mt-1 w-full max-w-sm" />
          )}
        </div>
      )}
    </section>
  )
}
