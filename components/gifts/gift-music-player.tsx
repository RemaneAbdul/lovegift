'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ExternalLink, Music2, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import { getLibraryTrack } from '@/config/music-library'
import { parseAuthorizedMusicLink } from '@/lib/music'
import type { GiftMusic } from '@/types/gift'

function midiToFreq(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export function GiftMusicPlayer({
  music,
  primary,
  surface,
  autoPlaySignal,
}: {
  music?: GiftMusic
  primary: string
  surface: string
  autoPlaySignal: number
}) {
  const [playing, setPlaying] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const timerRef = useRef<number | null>(null)
  const stopFlagRef = useRef(true)

  const mode = music?.mode ?? 'none'
  const libraryTrack = mode === 'library' ? getLibraryTrack(music?.trackId) : undefined
  const parsedLink = mode === 'link' ? parseAuthorizedMusicLink(music?.url) : null

  const stopSynth = useCallback(() => {
    stopFlagRef.current = true
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {})
      ctxRef.current = null
    }
  }, [])

  const startSynth = useCallback(() => {
    if (!libraryTrack) return
    stopSynth()
    stopFlagRef.current = false

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    ctxRef.current = ctx
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    const master = ctx.createGain()
    master.gain.setValueAtTime(0.14, ctx.currentTime)
    master.connect(ctx.destination)

    const beatSec = 60 / libraryTrack.bpm
    const melodyDur = libraryTrack.melody.reduce((acc, [, d]) => acc + d, 0) * beatSec
    const bassDur = libraryTrack.bass.reduce((acc, [, d]) => acc + d, 0) * beatSec
    const loopDurationSec = Math.max(melodyDur, bassDur)

    const scheduleLoop = () => {
      if (stopFlagRef.current || !ctxRef.current) return
      const startTime = ctx.currentTime + 0.05

      // Melody voice
      let mTime = startTime
      for (const [midi, beats] of libraryTrack.melody) {
        const dur = beats * beatSec
        if (midi > 0) {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = libraryTrack.waveform
          osc.frequency.setValueAtTime(midiToFreq(midi), mTime)

          gain.gain.setValueAtTime(0.0001, mTime)
          gain.gain.exponentialRampToValueAtTime(0.45, mTime + 0.04)
          gain.gain.exponentialRampToValueAtTime(0.0001, mTime + Math.max(0.12, dur * 0.95))

          osc.connect(gain)
          gain.connect(master)
          osc.start(mTime)
          osc.stop(mTime + dur)
        }
        mTime += dur
      }

      // Warm bass pad voice
      let bTime = startTime
      for (const [midi, beats] of libraryTrack.bass) {
        const dur = beats * beatSec
        if (midi > 0) {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = 'sine'
          osc.frequency.setValueAtTime(midiToFreq(midi), bTime)

          gain.gain.setValueAtTime(0.0001, bTime)
          gain.gain.linearRampToValueAtTime(0.28, bTime + 0.25)
          gain.gain.exponentialRampToValueAtTime(0.0001, bTime + Math.max(0.3, dur * 0.96))

          osc.connect(gain)
          gain.connect(master)
          osc.start(bTime)
          osc.stop(bTime + dur)
        }
        bTime += dur
      }

      timerRef.current = window.setTimeout(scheduleLoop, Math.max(500, (loopDurationSec - 0.1) * 1000))
    }

    scheduleLoop()
  }, [libraryTrack, stopSynth])

  useEffect(() => {
    return () => {
      stopSynth()
      if (audioRef.current) {
        audioRef.current.pause()
      }
    }
  }, [stopSynth])

  useEffect(() => {
    if (autoPlaySignal <= 0) return
    if (mode === 'library' && libraryTrack) {
      startSynth()
      setPlaying(true)
    } else if (mode === 'device' && audioRef.current) {
      audioRef.current
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
    } else if (mode === 'link' && parsedLink) {
      setExpanded(true)
    }
  }, [autoPlaySignal, mode, libraryTrack, parsedLink, startSynth])

  if (mode === 'none') return null
  if (mode === 'library' && !libraryTrack) return null
  if (mode === 'link' && !parsedLink) return null
  if (mode === 'device' && !music?.url) return null

  const displayTitle =
    music?.title || libraryTrack?.title || (parsedLink ? `Música no ${parsedLink.label}` : 'Música de fundo')

  function togglePlayback() {
    if (mode === 'link') {
      setExpanded((v) => !v)
      return
    }

    if (mode === 'library') {
      if (playing) {
        stopSynth()
        setPlaying(false)
      } else {
        startSynth()
        setPlaying(true)
      }
      return
    }

    if (mode === 'device' && audioRef.current) {
      if (playing) {
        audioRef.current.pause()
        setPlaying(false)
      } else {
        audioRef.current
          .play()
          .then(() => setPlaying(true))
          .catch(() => setPlaying(false))
      }
    }
  }

  return (
    <div className="no-print fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-2 sm:right-6">
      {mode === 'device' && music?.url && (
        <audio
          ref={audioRef}
          src={music.url}
          loop
          playsInline
          preload="metadata"
          onPause={() => setPlaying(false)}
          onPlay={() => setPlaying(true)}
        />
      )}

      {mode === 'link' && parsedLink && expanded && (
        <div
          className="w-[min(92vw,340px)] overflow-hidden rounded-2xl border shadow-2xl"
          style={{ backgroundColor: surface, borderColor: `${primary}33` }}
        >
          <div className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold" style={{ color: primary }}>
            <span className="flex items-center gap-1.5 truncate">
              <Music2 className="size-3.5 shrink-0" />
              {displayTitle}
            </span>
            <div className="flex items-center gap-1">
              <a
                href={parsedLink.openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex size-7 items-center justify-center rounded-full opacity-75 hover:opacity-100"
                aria-label={`Abrir no ${parsedLink.label}`}
              >
                <ExternalLink className="size-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex size-7 items-center justify-center rounded-full opacity-75 hover:opacity-100"
                aria-label="Minimizar leitor"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
          <iframe
            title={displayTitle}
            src={parsedLink.embedUrl}
            width="100%"
            height={parsedLink.provider === 'spotify' ? '152' : '190'}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="block border-0"
          />
        </div>
      )}

      <button
        type="button"
        onClick={togglePlayback}
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold shadow-xl backdrop-blur transition active:scale-95"
        style={{ backgroundColor: primary, color: surface, boxShadow: `0 12px 30px -10px ${primary}88` }}
        aria-label={
          mode === 'link'
            ? expanded
              ? 'Ocultar música'
              : 'Ouvir música'
            : playing
              ? 'Pausar música'
              : 'Tocar música'
        }
      >
        {mode === 'link' ? (
          expanded ? (
            <VolumeX className="size-4 shrink-0" />
          ) : (
            <Volume2 className="size-4 shrink-0" />
          )
        ) : playing ? (
          <Pause className="size-4 shrink-0" />
        ) : (
          <Play className="size-4 shrink-0" />
        )}
        <span className="max-w-36 truncate">{displayTitle}</span>
      </button>
    </div>
  )
}
