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
  const shouldPlayLinkRef = useRef(false)

  const mode = music?.mode ?? 'none'
  const libraryTrack = mode === 'library' ? getLibraryTrack(music?.trackId) : undefined
  const parsedLink = mode === 'link' ? parseAuthorizedMusicLink(music?.url) : null

  const getOrCreateAudioContext = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      ctxRef.current = new AudioCtx()
    }
    const ctx = ctxRef.current
    // Required on iPhone Safari: unlock AudioContext synchronously inside a user gesture
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    try {
      const buffer = ctx.createBuffer(1, 1, 22050)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(ctx.destination)
      source.start(0)
    } catch {
      // Ignore unlock errors on older browsers
    }
    return ctx
  }, [])

  const stopSynth = useCallback(() => {
    stopFlagRef.current = true
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (ctxRef.current && ctxRef.current.state === 'running') {
      ctxRef.current.suspend().catch(() => {})
    }
  }, [])

  const startSynth = useCallback(() => {
    if (!libraryTrack) return
    stopFlagRef.current = false
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }

    const ctx = getOrCreateAudioContext()
    if (!ctx) return

    const master = ctx.createGain()
    master.gain.setValueAtTime(0.18, ctx.currentTime)
    master.connect(ctx.destination)

    const beatSec = 60 / libraryTrack.bpm
    const melodyDur = libraryTrack.melody.reduce((acc, [, d]) => acc + d, 0) * beatSec
    const bassDur = libraryTrack.bass.reduce((acc, [, d]) => acc + d, 0) * beatSec
    const loopDurationSec = Math.max(melodyDur, bassDur)

    const scheduleLoop = () => {
      if (stopFlagRef.current || !ctxRef.current) return
      const activeCtx = ctxRef.current
      if (activeCtx.state === 'suspended') {
        activeCtx.resume().catch(() => {})
      }
      const startTime = activeCtx.currentTime + 0.04

      let mTime = startTime
      for (const [midi, beats] of libraryTrack.melody) {
        const dur = beats * beatSec
        if (midi > 0) {
          const osc = activeCtx.createOscillator()
          const gain = activeCtx.createGain()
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
          const osc = activeCtx.createOscillator()
          const gain = activeCtx.createGain()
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
  }, [libraryTrack, getOrCreateAudioContext])

  const sendYouTubeCommand = useCallback((func: 'playVideo' | 'pauseVideo' | 'unMute') => {
    try {
      const win = iframeRef.current?.contentWindow
      if (!win) return
      win.postMessage(JSON.stringify({ event: 'listening' }), '*')
      win.postMessage(JSON.stringify({ event: 'command', func, args: [] }), '*')
    } catch {
      // Ignore cross-origin errors
    }
  }, [])

  // Runs synchronously inside the "Abrir presente" click/tap handler (crucial for iPhone Safari & Android Chrome)
  const playNow = useCallback(() => {
    if (mode === 'library' && libraryTrack) {
      startSynth()
      setPlaying(true)
    } else if (mode === 'device' && audioRef.current) {
      const el = audioRef.current
      el.muted = false
      el.volume = 1
      if (el.readyState === 0) el.load()
      el.play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false))
    } else if (mode === 'link' && parsedLink) {
      shouldPlayLinkRef.current = true
      setLinkActive(true)
      setPlaying(true)
      if (parsedLink.provider === 'youtube') {
        sendYouTubeCommand('unMute')
        sendYouTubeCommand('playVideo')
      }
    }
  }, [mode, libraryTrack, parsedLink, startSynth, sendYouTubeCommand])

  useImperativeHandle(ref, () => ({ playNow }), [playNow])

  useEffect(() => {
    return () => {
      stopFlagRef.current = true
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {})
        ctxRef.current = null
      }
      if (audioRef.current) {
        audioRef.current.pause()
      }
    }
  }, [])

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
      const el = audioRef.current
      if (playing) {
        el.pause()
        setPlaying(false)
      } else {
        el.muted = false
        el.volume = 1
        if (el.readyState === 0) el.load()
        el.play()
          .then(() => setPlaying(true))
          .catch(() => setPlaying(false))
      }
      return
    }

    if (mode === 'link' && parsedLink) {
      if (!linkActive) {
        shouldPlayLinkRef.current = true
        setLinkActive(true)
        setPlaying(true)
        return
      }
      if (parsedLink.provider === 'youtube') {
        if (playing) {
          shouldPlayLinkRef.current = false
          sendYouTubeCommand('pauseVideo')
          setPlaying(false)
        } else {
          shouldPlayLinkRef.current = true
          sendYouTubeCommand('unMute')
          sendYouTubeCommand('playVideo')
          setPlaying(true)
        }
      } else {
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

      {/* Kept inside the viewport (tiny 2x2 transparent) so mobile Safari/Chrome don't throttle off-screen iframes */}
      {mode === 'link' && parsedLink && linkActive && (
        <iframe
          ref={iframeRef}
          title={displayTitle}
          src={parsedLink.embedUrl}
          width={2}
          height={2}
          tabIndex={-1}
          aria-hidden="true"
          onLoad={() => {
            if (parsedLink.provider === 'youtube' && shouldPlayLinkRef.current) {
              window.setTimeout(() => {
                sendYouTubeCommand('unMute')
                sendYouTubeCommand('playVideo')
              }, 250)
            }
          }}
          allow="autoplay; encrypted-media; picture-in-picture"
          className="pointer-events-none fixed right-0 bottom-0 size-0.5 border-0 opacity-[0.01]"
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

      {mode === 'link' && (parsedLink?.provider === 'spotify' || parsedLink?.provider === 'youtube') && (
        <a
          href={parsedLink.openUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Abrir ${displayTitle} no ${parsedLink.label}`}
          title={`Abrir no ${parsedLink.label}`}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full shadow-lg transition active:scale-95"
          style={{ backgroundColor: surface, color: primary }}
        >
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      )}
    </div>
  )
})
