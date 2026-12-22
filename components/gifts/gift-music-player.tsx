'use client'

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ExternalLink, Music2, Pause, Play } from 'lucide-react'
import { getLibraryTrack } from '@/config/music-library'
import { parseAuthorizedMusicLink } from '@/lib/music'
import type { GiftMusic } from '@/types/gift'

export type GiftMusicPlayerHandle = {
  playNow: () => void
}

function midiToFreq(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12)
}

export const GiftMusicPlayer = forwardRef<
  GiftMusicPlayerHandle,
  {
    music?: GiftMusic
    primary: string
    surface: string
  }
>(function GiftMusicPlayer({ music, primary, surface }, ref) {
  const [playing, setPlaying] = useState(false)
  const [linkActive, setLinkActive] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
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

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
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

      timerRef.current = window.setTimeout(
        scheduleLoop,
        Math.max(500, (loopDurationSec - 0.1) * 1000),
      )
    }

    scheduleLoop()
  }, [libraryTrack, stopSynth])

  const sendYouTubeCommand = useCallback((func: 'playVideo' | 'pauseVideo') => {
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func, args: [] }),
        '*',
      )
    } catch {
      // Ignore cross-origin postMessage errors
    }
  }, [])

  // Executes synchronously inside the "Abrir presente" click handler so mobile/iPhone Safari permits autoplay
  const playNow = useCallback(() => {
    if (mode === 'library' && libraryTrack) {
      startSynth()
      setPlaying(true)
    } else if (mode === 'device' && audioRef.current) {
      audioRef.current
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
    } else if (mode === 'link' && parsedLink) {
      if (parsedLink.provider === 'youtube') {
        setLinkActive(true)
        setPlaying(true)
        sendYouTubeCommand('playVideo')
      } else {
        setLinkActive(true)
        setPlaying(true)
      }
    }
  }, [mode, libraryTrack, parsedLink, startSynth, sendYouTubeCommand])

  useImperativeHandle(ref, () => ({ playNow }), [playNow])

  useEffect(() => {
    return () => {
      stopSynth()
      if (audioRef.current) {
        audioRef.current.pause()
      }
    }
  }, [stopSynth])

  if (mode === 'none') return null
  if (mode === 'library' && !libraryTrack) return null
  if (mode === 'link' && !parsedLink) return null
  if (mode === 'device' && !music?.url) return null

  const displayTitle =
    music?.title?.trim() ||
    libraryTrack?.title ||
    (parsedLink ? `Música (${parsedLink.label})` : 'Música de fundo')

  function togglePlayback() {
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
      return
    }

    if (mode === 'link' && parsedLink) {
      if (!linkActive) {
        setLinkActive(true)
        setPlaying(true)
        return
      }
      if (parsedLink.provider === 'youtube') {
        if (playing) {
          sendYouTubeCommand('pauseVideo')
          setPlaying(false)
        } else {
          sendYouTubeCommand('playVideo')
          setPlaying(true)
        }
      } else {
        // Spotify embeds don't expose play/pause postMessage without visible iframe, so toggle link audio mount
        setLinkActive(false)
        setPlaying(false)
      }
    }
  }

  return (
    <div className="no-print fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex items-center gap-1.5 sm:right-6">
      {mode === 'device' && music?.url && (
        <audio
          ref={audioRef}
          src={music.url}
          loop
          playsInline
          preload="auto"
          onPause={() => setPlaying(false)}
          onPlay={() => setPlaying(true)}
        />
      )}

      {/* Visually hidden audio-only embed for YouTube/Spotify so the video/player NEVER covers the gift */}
      {mode === 'link' && parsedLink && linkActive && (
        <iframe
          ref={iframeRef}
          title={displayTitle}
          src={parsedLink.embedUrl}
          width={1}
          height={1}
          tabIndex={-1}
          aria-hidden="true"
          allow="autoplay; encrypted-media; picture-in-picture"
          className="pointer-events-none fixed -left-[9999px] size-px opacity-0"
        />
      )}

      <button
        type="button"
        onClick={togglePlayback}
        className="inline-flex min-h-11 max-w-[min(78vw,260px)] items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold shadow-xl backdrop-blur transition active:scale-95"
        style={{
          backgroundColor: primary,
          color: surface,
          boxShadow: `0 12px 30px -10px ${primary}88`,
        }}
        aria-label={playing ? `Pausar ${displayTitle}` : `Tocar ${displayTitle}`}
      >
        <span
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${surface}22` }}
        >
          {playing ? (
            <Pause className="size-3.5" aria-hidden="true" />
          ) : (
            <Play className="size-3.5 translate-x-[1px]" aria-hidden="true" />
          )}
        </span>
        <Music2
          className={`size-3.5 shrink-0 ${playing ? 'animate-pulse motion-reduce:animate-none' : 'opacity-80'}`}
          aria-hidden="true"
        />
        <span className="truncate">{displayTitle}</span>
      </button>

      {/* Discreet link icon for Spotify (since browsers may require opening Spotify directly for playback) */}
      {mode === 'link' && parsedLink?.provider === 'spotify' && (
        <a
          href={parsedLink.openUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Ouvir ${displayTitle} no Spotify`}
          title="Abrir no Spotify"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full shadow-lg transition active:scale-95"
          style={{ backgroundColor: surface, color: primary }}
        >
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </div>
  )
})
